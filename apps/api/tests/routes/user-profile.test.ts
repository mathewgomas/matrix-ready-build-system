import { describe, it, expect, vi, beforeEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { prisma } from '@repo/database';
import userRoutes from '../../src/routes/user.routes.js';

vi.mock('@repo/database', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
    },
    userRole: {
      findMany: vi.fn().mockResolvedValue([]),
    },
  },
  Prisma: {
    PrismaClientKnownRequestError: class extends Error {
      code?: string;
    },
  },
}));

vi.mock('../../src/lib/prisma.js', async () => {
  const db = await import('@repo/database');
  return {
    prisma: db.prisma,
    default: db.prisma,
  };
});

describe('User Profile Routes (/api/users/me & /api/users/profile)', () => {
  const app = express();
  app.use(express.json());
  app.use('/api/users', userRoutes);

  const secret = process.env.JWT_SECRET || 'dev-jwt-secret-key-fallback-32-chars-long';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not expose password hash on GET /api/users/me', async () => {
    const token = jwt.sign({ userId: 'user-pro-1', email: 'pro@demo.com', role: 'PRO' }, secret, {
      expiresIn: '15m',
    });

    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: 'user-pro-1',
      email: 'pro@demo.com',
      password: '$2b$10$hashedsecretvalue1234567890',
      name: 'Pro User',
      plan: 'PRO',
      usage: 0,
      createdAt: new Date('2026-12-11T01:20:30.079Z'),
    } as never);

    const res = await request(app).get('/api/users/me').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.password).toBeUndefined();
    expect(res.body.data.passwordHash).toBeUndefined();
    expect(res.body.data).toMatchObject({
      id: 'user-pro-1',
      userId: 'user-pro-1',
      email: 'pro@demo.com',
      name: 'Pro User',
      plan: 'PRO',
      role: 'PRO',
      usage: 0,
    });
  });

  it('does not expose password hash on GET /api/users/profile', async () => {
    const token = jwt.sign({ userId: 'user-pro-1', email: 'pro@demo.com', role: 'PRO' }, secret, {
      expiresIn: '15m',
    });

    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: 'user-pro-1',
      email: 'pro@demo.com',
      password: '$2b$10$hashedsecretvalue1234567890',
      name: 'Pro User',
      plan: 'PRO',
      usage: 0,
      createdAt: new Date('2026-12-11T01:20:30.079Z'),
    } as never);

    const res = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.password).toBeUndefined();
    expect(res.body.data.passwordHash).toBeUndefined();
  });
});
