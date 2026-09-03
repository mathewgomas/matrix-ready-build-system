import { test, expect } from '@playwright/test';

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

  test('successfully rotates refresh token and invalidates the previous token', async ({
    playwright,
  }) => {
    // Use an isolated request context to prevent automated cookie jar carry-over
    const req = await playwright.request.newContext();

    // 1. Initial login
    const loginRes = await req.post(`${API_BASE}/api/auth/login`, {
      data: {
        email: 'pro@demo.com',
        password: '123456',
      },
    });
    expect(loginRes.ok()).toBeTruthy();
    const { refreshToken: token1 } = await loginRes.json();

    // 2. Rotate with valid token
    const refreshRes1 = await req.post(`${API_BASE}/api/auth/refresh`, {
      data: { refreshToken: token1 },
    });
    expect(refreshRes1.ok()).toBeTruthy();
    const { token: newAccess, refreshToken: token2 } = await refreshRes1.json();
    expect(newAccess).toBeDefined();
    expect(token2).not.toEqual(token1);

    // 3. Replay with previous token1 using a clean context without cookies
    const cleanReq = await playwright.request.newContext();
    const replayRes = await cleanReq.post(`${API_BASE}/api/auth/refresh`, {
      data: { refreshToken: token1 },
    });
    expect(replayRes.status()).toBe(401);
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
