import { limitFor } from '../lib/rateLimitConfig.js';
import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma.js';
import { AuthService } from '../services/auth.service.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireCsrfAndOrigin } from '../middleware/csrf.js';
import { attachCsrfCookie, verifySignedCsrfToken, getCsrfCookieName } from '../utils/csrf.js';
import { RequestHandler } from 'express';

export const authRouter = Router();

const ALLOWED_ORIGINS = new Set(
  ['http://localhost:3001', 'http://127.0.0.1:3001', process.env.FRONTEND_URL].filter(
    Boolean
  ) as string[]
);

function isValidOrigin(req: Request): boolean {
  const origin =
    req.get('origin') || (req.get('referer') ? new URL(req.get('referer')!).origin : null);
  return !origin || ALLOWED_ORIGINS.has(origin);
}

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: limitFor(20),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again later.' },
});

const refreshRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: limitFor(60),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many refresh attempts. Please re-authenticate.' },
});

// ─── LOGIN ─────────────────────────────────────────────────────────────
authRouter.post(
  '/login',
  loginRateLimiter as unknown as RequestHandler,
  async (req: Request, res: Response) => {
    const { email, password } = req.body || {};

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    try {
      const user = await prisma.user.findUnique({
        where: { email: email.trim().toLowerCase() },
      });

      if (!user) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      // Role will be embedded in JWT claims via AuthService
      const userRole = await AuthService.resolveRole(user.id);
      const accessToken = AuthService.generateAccessToken({
        id: user.id,
        email: user.email,
        role: userRole,
      });

      const refreshToken = await AuthService.issueRefreshToken(user.id, {
        userAgent: req.get('user-agent'),
        ipAddress: req.ip,
      });

      res.cookie('refresh_token', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: '/api/auth',
      });

      attachCsrfCookie(res, user.id);

      res.json({
        token: accessToken,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: userRole,
        },
      });
    } catch (err) {
      console.error('[AUTH ERROR]', err);
      res.status(500).json({ error: 'Authentication internal server error' });
    }
  }
);

// ─── REFRESH ───────────────────────────────────────────────────────────
authRouter.post(
  '/refresh',
  refreshRateLimiter as unknown as RequestHandler,
  async (req: Request, res: Response) => {
    if (!isValidOrigin(req)) {
      res.status(403).json({ error: 'Invalid request origin' });
      return;
    }

    const isCookieAuth = !req.body?.refreshToken && Boolean(req.cookies?.refresh_token);
    const refreshToken = req.body?.refreshToken || req.cookies?.refresh_token;

    if (!refreshToken) {
      res.status(401).json({ error: 'Refresh token missing' });
      return;
    }

    try {
      if (isCookieAuth) {
        const tokenHash = AuthService.hashToken(refreshToken);
        const existingRecord = await prisma.refreshToken.findUnique({
          where: { tokenHash },
          select: { userId: true },
        });

        const csrfCookie = req.cookies?.[getCsrfCookieName()];
        const csrfHeader = req.get('x-csrf-token');

        if (
          !existingRecord ||
          !verifySignedCsrfToken(csrfHeader, csrfCookie, existingRecord.userId)
        ) {
          res.status(403).json({ error: 'Forbidden: Invalid or missing CSRF token' });
          return;
        }
      }

      const rotated = await AuthService.rotateRefreshToken(refreshToken, {
        userAgent: req.get('user-agent'),
        ipAddress: req.ip,
      });

      if (!rotated) {
        res.clearCookie('refresh_token', { path: '/api/auth' });
        res.clearCookie(getCsrfCookieName(), { path: '/' });
        res.status(401).json({ error: 'Invalid, expired, or replayed refresh token' });
        return;
      }

      res.cookie('refresh_token', rotated.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: '/api/auth',
      });

      attachCsrfCookie(res, rotated.user.id);

      res.json({
        token: rotated.accessToken,
        refreshToken: rotated.refreshToken,
        user: rotated.user,
      });
    } catch (err) {
      console.error('[AUTH REFRESH ERROR]', err);
      res.status(500).json({ error: 'Failed to refresh token' });
    }
  }
);

// ─── LOGOUT ────────────────────────────────────────────────────────────
authRouter.post('/logout', async (req: Request, res: Response) => {
  const refreshToken = req.body?.refreshToken || req.cookies?.refresh_token;

  if (refreshToken) {
    await AuthService.revokeRefreshToken(refreshToken);
  }

  res.clearCookie('refresh_token', { path: '/api/auth' });
  res.clearCookie(getCsrfCookieName(), { path: '/' });
  res.json({ message: 'Successfully logged out and revoked session' });
});

// ─── ACTIVE SESSION MANAGEMENT ──────────────────────────────────────

// GET /api/auth/sessions
authRouter.get('/sessions', protect, async (req: Request, res: Response) => {
  try {
    const rawRefreshToken = req.cookies?.refresh_token;
    let currentFamilyId: string | undefined;

    if (rawRefreshToken) {
      const tokenHash = AuthService.hashToken(rawRefreshToken);
      const record = await prisma.refreshToken.findUnique({
        where: { tokenHash },
        select: { familyId: true },
      });
      currentFamilyId = record?.familyId;
    }

    const sessions = await AuthService.listSessions(req.user!.id!, currentFamilyId);

    res.json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    console.error('[AUTH ERROR] Failed to fetch active sessions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve active sessions',
    });
  }
});

// DELETE /api/auth/sessions/:familyId
authRouter.delete(
  '/sessions/:familyId',
  protect,
  requireCsrfAndOrigin,
  async (req: Request, res: Response) => {
    try {
      const { familyId } = req.params;
      const userId = req.user!.id!;

      await AuthService.revokeSession(userId, familyId);

      const rawRefreshToken = req.cookies?.refresh_token;
      if (rawRefreshToken) {
        const tokenHash = AuthService.hashToken(rawRefreshToken);
        const activeRecord = await prisma.refreshToken.findUnique({
          where: { tokenHash },
          select: { familyId: true },
        });

        if (activeRecord?.familyId === familyId) {
          res.clearCookie('refresh_token', { path: '/api/auth' });
          res.clearCookie(getCsrfCookieName(), { path: '/' });
        }
      }

      res.json({
        success: true,
        message: 'Session revoked successfully',
      });
    } catch (error) {
      console.error('[AUTH ERROR] Failed to revoke session:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to revoke session',
      });
    }
  }
);

// DELETE /api/auth/sessions
authRouter.delete(
  '/sessions',
  protect,
  requireCsrfAndOrigin,
  async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id!;
      const rawRefreshToken = req.cookies?.refresh_token;

      if (!rawRefreshToken) {
        res.status(400).json({
          success: false,
          message: 'No active session token detected to preserve current session',
        });
        return;
      }

      const tokenHash = AuthService.hashToken(rawRefreshToken);
      const currentSession = await prisma.refreshToken.findUnique({
        where: { tokenHash },
        select: { familyId: true },
      });

      if (!currentSession?.familyId) {
        res.status(400).json({
          success: false,
          message: 'Unable to identify current session context',
        });
        return;
      }

      await AuthService.revokeAllOtherSessions(userId, currentSession.familyId);

      res.json({
        success: true,
        message: 'All other sessions have been logged out',
      });
    } catch (error) {
      console.error('[AUTH ERROR] Failed to revoke other sessions:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to revoke other sessions',
      });
    }
  }
);

export default authRouter;
