import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { prisma } from '@repo/database';
import { AuthService } from '../services/auth.service.js';

export const authRouter = Router();

const isProduction = process.env.NODE_ENV === 'production';

// Strict rate limit in production; permissive in development/testing or on localhost
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProduction ? 10 : 5000,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  skip: (req) =>
    !isProduction || req.ip === '127.0.0.1' || req.ip === '::1' || req.ip === '::ffff:127.0.0.1',
  message: { error: 'Too many authentication attempts. Please try again in 15 minutes.' },
});

const refreshRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProduction ? 30 : 10000,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  skip: (req) =>
    !isProduction || req.ip === '127.0.0.1' || req.ip === '::1' || req.ip === '::ffff:127.0.0.1',
  message: { error: 'Too many refresh attempts. Please re-authenticate.' },
});

authRouter.post('/login', authRateLimiter, async (req: Request, res: Response) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  try {
    const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const accessToken = AuthService.generateAccessToken(user);
    const refreshToken = await AuthService.issueRefreshToken(user.id);

    // Set secure HTTP-only cookie for refresh token
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/api/auth',
    });

    res.json({
      token: accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (err) {
    console.error('[AUTH ERROR]', err);
    res.status(500).json({ error: 'Authentication internal server error' });
  }
});

authRouter.post('/refresh', refreshRateLimiter, async (req: Request, res: Response) => {
  const refreshToken = req.body?.refreshToken || req.cookies?.refresh_token;

  if (!refreshToken) {
    res.status(401).json({ error: 'Refresh token missing' });
    return;
  }

  try {
    const rotated = await AuthService.rotateRefreshToken(refreshToken);
    if (!rotated) {
      res.clearCookie('refresh_token', { path: '/api/auth' });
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

    res.json({
      token: rotated.accessToken,
      refreshToken: rotated.refreshToken,
      user: rotated.user,
    });
  } catch (err) {
    console.error('[AUTH REFRESH ERROR]', err);
    res.status(500).json({ error: 'Failed to refresh token' });
  }
});

authRouter.post('/logout', async (req: Request, res: Response) => {
  const refreshToken = req.body?.refreshToken || req.cookies?.refresh_token;

  if (refreshToken) {
    await AuthService.revokeRefreshToken(refreshToken);
  }

  res.clearCookie('refresh_token', { path: '/api/auth' });
  res.json({ message: 'Successfully logged out and revoked session' });
});

export default authRouter;
