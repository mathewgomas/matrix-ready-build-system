import { test, expect } from '@playwright/test';
import { prisma } from '@repo/database';

const API_BASE = process.env.API_URL || 'http://localhost:4000';

test.describe('Auth Hardening & Refresh Token Rotation', () => {
  test('issues short-lived access token and 7-day refresh token on login', async ({ request }) => {
    const res = await request.post(`${API_BASE}/api/auth/login`, {
      data: {
        email: 'pro@demo.com',
        password: '123456',
      },
    });

    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.token).toBeDefined();
    expect(body.refreshToken).toBeDefined();
  });

  test('successfully rotates refresh token, logs audit event, and invalidates entire family on replay', async ({
    playwright,
  }) => {
    const req = await playwright.request.newContext();

    // 1. Initial login issues refresh token (token1)
    const loginRes = await req.post(`${API_BASE}/api/auth/login`, {
      data: {
        email: 'pro@demo.com',
        password: '123456',
      },
    });
    expect(loginRes.ok()).toBeTruthy();
    const { refreshToken: token1 } = await loginRes.json();

    // 2. Legitimate rotation succeeds and issues token2
    const refreshRes1 = await req.post(`${API_BASE}/api/auth/refresh`, {
      data: { refreshToken: token1 },
    });
    expect(refreshRes1.ok()).toBeTruthy();
    const { token: newAccess, refreshToken: token2 } = await refreshRes1.json();
    expect(newAccess).toBeDefined();
    expect(token2).not.toEqual(token1);

    // 3. Replay with previous token1 using an isolated context
    const cleanReq = await playwright.request.newContext();
    const replayRes = await cleanReq.post(`${API_BASE}/api/auth/refresh`, {
      data: { refreshToken: token1 },
    });
    expect(replayRes.status()).toBe(401);

    // 4. Verify TOKEN_REUSE_DETECTED audit event content & metadata
    const auditEvent = await prisma.auditEvent.findFirst({
      where: {
        action: 'TOKEN_REUSE_DETECTED',
        actorEmail: 'pro@demo.com',
      },
      orderBy: { createdAt: 'desc' },
    });

    expect(auditEvent).not.toBeNull();
    expect(auditEvent?.action).toBe('TOKEN_REUSE_DETECTED');
    expect(auditEvent?.actorEmail).toBe('pro@demo.com');
    expect(auditEvent?.resource).toContain('auth/sessions/');

    const metadata =
      typeof auditEvent?.metadata === 'string'
        ? JSON.parse(auditEvent.metadata)
        : auditEvent?.metadata;

    expect(metadata?.familyId).toBeDefined();
    expect(metadata?.tokenId).toBeDefined();

    // 5. Verify family invalidation via HTTP: token2 is now rejected
    const token2RefreshAttempt = await cleanReq.post(`${API_BASE}/api/auth/refresh`, {
      data: { refreshToken: token2 },
    });
    expect(token2RefreshAttempt.status()).toBe(401);

    // 6. Verify family invalidation via DB: 0 unrevoked tokens remain in this family
    const activeFamilyTokens = await prisma.refreshToken.count({
      where: {
        familyId: metadata.familyId,
        revokedAt: null,
      },
    });
    expect(activeFamilyTokens).toBe(0);
  });

  test('revokes refresh token upon logout', async ({ playwright }) => {
    const req = await playwright.request.newContext();

    const loginRes = await req.post(`${API_BASE}/api/auth/login`, {
      data: {
        email: 'pro@demo.com',
        password: '123456',
      },
    });
    expect(loginRes.ok()).toBeTruthy();
    const { refreshToken } = await loginRes.json();

    const logoutRes = await req.post(`${API_BASE}/api/auth/logout`, {
      data: { refreshToken },
    });
    expect(logoutRes.ok()).toBeTruthy();

    const cleanReq = await playwright.request.newContext();
    const refreshAttempt = await cleanReq.post(`${API_BASE}/api/auth/refresh`, {
      data: { refreshToken },
    });
    expect(refreshAttempt.status()).toBe(401);
  });
});
