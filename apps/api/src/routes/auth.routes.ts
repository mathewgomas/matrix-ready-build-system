import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma.js';
import { AuthService } from '../services/auth.service.js';
import { attachCsrfCookie, verifySignedCsrfToken, getCsrfCookieName } from '../utils/csrf.js';

export const authRouter = Router();

const ALLOWED_ORIGINS = new Set(
  ['http://localhost:3001', 'http://127.0.0.1:3001', process.env.FRONTEND_URL].filter(Boolean)
);

function isValidOrigin(req: Request): boolean {
  const origin =
    req.get('origin') || (req.get('referer') ? new URL(req.get('referer')!).origin : null);
  return !origin || ALLOWED_ORIGINS.has(origin);
}

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again later.' },
});

const refreshRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many refresh attempts. Please re-authenticate.' },
});

// ─── LOGIN ─────────────────────────────────────────────────────────────
authRouter.post('/login', loginRateLimiter, async (req: Request, res: Response) => {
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

    const accessToken = AuthService.generateAccessToken(user);
    const refreshToken = await AuthService.issueRefreshToken(user.id);

    // Set secure HTTP-only refresh token cookie
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/api/auth',
    });

    // Set HMAC-signed CSRF cookie (path: '/')
    attachCsrfCookie(res, user.id);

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

// ─── REFRESH ───────────────────────────────────────────────────────────
authRouter.post('/refresh', refreshRateLimiter, async (req: Request, res: Response) => {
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
    const rotated = await AuthService.rotateRefreshToken(refreshToken);
    if (!rotated) {
      res.clearCookie('refresh_token', { path: '/api/auth' });
      res.clearCookie(getCsrfCookieName(), { path: '/' });
      res.status(401).json({ error: 'Invalid, expired, or replayed refresh token' });
      return;
    }

    // If using cookie session auth, require valid signed CSRF header
    if (isCookieAuth) {
      const csrfCookie = req.cookies?.[getCsrfCookieName()];
      const csrfHeader = req.get('x-csrf-token');

      if (!verifySignedCsrfToken(csrfHeader, csrfCookie, rotated.user.id)) {
        res.status(403).json({ error: 'Forbidden: Invalid or missing CSRF token' });
        return;
      }
    }

    res.cookie('refresh_token', rotated.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/api/auth',
    });

    // Re-issue a fresh CSRF cookie bound to the user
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
});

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

export default authRouter;
