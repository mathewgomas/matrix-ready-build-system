import { describe, it, expect, vi, beforeEach } from 'vitest';
import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import prisma from '../../src/lib/prisma.js';
import { AuthService } from '../../src/services/auth.service.js';
import { authRouter } from '../../src/routes/auth.routes.js';
import { generateCsrfBundle } from '../../src/utils/csrf.js';

vi.mock('../../src/lib/prisma.js', () => ({
  default: {
    user: { findUnique: vi.fn() },
    refreshToken: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
  },
}));

describe('POST /api/auth/refresh CSRF ordering', () => {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/auth', authRouter);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects cookie-based refresh with 403 before rotating or revoking token when CSRF header is missing', async () => {
    const rotateSpy = vi.spyOn(AuthService, 'rotateRefreshToken');
    const csrfBundle = generateCsrfBundle('user-123');

    vi.mocked(prisma.refreshToken.findUnique).mockResolvedValue({
      userId: 'user-123',
    } as never);

    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Origin', 'http://localhost:3001')
      .set('Cookie', [
        'refresh_token=raw-refresh-token-abc',
        `${csrfBundle.cookieName}=${csrfBundle.cookieValue}`,
      ]);

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/CSRF/i);
    expect(rotateSpy).not.toHaveBeenCalled();
    expect(prisma.refreshToken.update).not.toHaveBeenCalled();
    expect(prisma.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  it('allows cookie-based refresh and rotates token when valid CSRF header and cookie are provided', async () => {
    const csrfBundle = generateCsrfBundle('user-123');

    vi.mocked(prisma.refreshToken.findUnique).mockResolvedValue({
      userId: 'user-123',
    } as never);

    const rotateSpy = vi.spyOn(AuthService, 'rotateRefreshToken').mockResolvedValue({
      accessToken: 'new-access-jwt',
      refreshToken: 'new-refresh-token',
      user: {
        id: 'user-123',
        email: 'pro@demo.com',
        name: 'Pro User',
        role: 'PRO',
      },
    });

    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Origin', 'http://localhost:3001')
      .set('x-csrf-token', csrfBundle.rawToken)
      .set('Cookie', [
        'refresh_token=raw-refresh-token-abc',
        `${csrfBundle.cookieName}=${csrfBundle.cookieValue}`,
      ]);

    expect(res.status).toBe(200);
    expect(rotateSpy).toHaveBeenCalledOnce();
    expect(res.body.token).toBe('new-access-jwt');
  });
});
