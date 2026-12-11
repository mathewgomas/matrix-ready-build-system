import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';

const JWT_SECRET =
  process.env.JWT_SECRET ||
  (process.env.NODE_ENV !== 'production' ? 'dev-jwt-secret-key-fallback-32-chars-long' : undefined);

if (!JWT_SECRET || Buffer.byteLength(JWT_SECRET, 'utf8') < 32) {
  throw new Error('FATAL: JWT_SECRET must be defined and at least 32 bytes long.');
}

// 1. Standard Access Token Protect (for normal API calls)
export const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies?.access_token) {
      token = req.cookies.access_token;
    } else if (req.cookies?.token || req.cookies?.auth_token || req.cookies?.auth_token) {
      token = req.cookies.token || req.cookies.auth_token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required',
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });

    const targetId = decoded.userId || decoded.id || decoded.sub;
    if (!targetId) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token payload',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: targetId },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found',
      });
    }

    // Attach user with normalized role & IDs for RBAC middleware
    const resolvedRole = decoded.role || user.role || 'FREE';

    req.user = {
      id: user.id,
      userId: user.id,
      email: user.email,
      name: user.name ?? null,
      plan: user.plan ?? 'FREE',
      role: resolvedRole,
      usage: user.usage ?? 0,
      ...(user.createdAt !== undefined ? { createdAt: user.createdAt } : {}),
    };
    return next();
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Auth Error:', error.message);
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid token',
    });
  }
};

// 2. Refresh Token Verification Middleware (populates req.user for /refresh CSRF checks)
export const verifyRefreshTokenMiddleware = async (req, res, next) => {
  try {
    const rawRefreshToken = req.cookies?.refresh_token;

    if (!rawRefreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token required',
      });
    }

    // Match hashed token against the database RefreshToken model
    const tokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');

    const storedToken = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    // Detect replay attack or expired token
    if (!storedToken || storedToken.revokedAt || storedToken.expiresAt < new Date()) {
      if (storedToken?.userId) {
        // Revoke all tokens for user on detected reuse
        await prisma.refreshToken.updateMany({
          where: { userId: storedToken.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        console.warn(
          `[SECURITY ALERT] Replay detected for user ${storedToken.userId}. Revoked all tokens.`
        );
      }
      return res.status(401).json({
        success: false,
        message: 'Invalid, expired, or revoked refresh token',
      });
    }

    // Attach sanitized user and token record for downstream handlers
    const refreshUser = storedToken.user;
    req.user = {
      id: refreshUser.id,
      userId: refreshUser.id,
      email: refreshUser.email,
      name: refreshUser.name ?? null,
      plan: refreshUser.plan ?? 'FREE',
      role: refreshUser.role ?? refreshUser.plan ?? 'FREE',
      usage: refreshUser.usage ?? 0,
      ...(refreshUser.createdAt !== undefined ? { createdAt: refreshUser.createdAt } : {}),
    };
    req.refreshTokenRecord = storedToken;
    return next();
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Refresh Token Verification Error:', error);
    }
    return res.status(401).json({
      success: false,
      message: 'Failed to authenticate refresh token',
    });
  }
};

export const authorize = () => {
  return (req, res, next) => {
    next();
  };
};
