import { test, expect } from '@playwright/test';

const TARGET_API_URL = process.env.SMOKE_API_URL || process.env.API_URL || 'http://127.0.0.1:4000';
// Next.js dev server defaults to 3001 in dev
const TARGET_WEB_URL =
  process.env.SMOKE_WEB_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://127.0.0.1:3001';

const TEST_EMAIL = process.env.SMOKE_USER_EMAIL || process.env.E2E_PRO_EMAIL || 'pro@demo.com';
const TEST_PASSWORD = process.env.SMOKE_USER_PASSWORD || process.env.E2E_PRO_PASSWORD || '123456';

test.describe('Production Canary Smoke Suite', () => {
  test('1. API Health Check responds 200 with status healthy or ok', async ({ request }) => {
    const res = await request.get(`${TARGET_API_URL}/health`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    // Accept either 'healthy' or 'ok' for compatibility across environments
    expect(['healthy', 'ok']).toContain(body.status);
  });

  test('2. Prometheus Metrics endpoint responds 200', async ({ request }) => {
    const res = await request.get(`${TARGET_API_URL}/metrics`);
    expect(res.status()).toBe(200);
    const text = await res.text();
    expect(text).toContain('process_cpu_user_seconds_total');
  });

  test('3. Authentication login yields token', async ({ request }) => {
    const res = await request.post(`${TARGET_API_URL}/api/auth/login`, {
      data: { email: TEST_EMAIL, password: TEST_PASSWORD },
    });
    expect(res.status()).toBe(200);
    const data = await res.json();
    const token = data.token || data.accessToken || data.jwt || (data.data && data.data.token);
    expect(token).toBeTruthy();
  });

  test('4. Dashboard responds 200 OK or redirect', async ({ request }) => {
    const res = await request.get(`${TARGET_WEB_URL}/dashboard`);
    expect([200, 307, 308]).toContain(res.status());
  });

  test('5. Governance Admin endpoint responds with authorized payload', async ({ request }) => {
    const loginRes = await request.post(`${TARGET_API_URL}/api/auth/login`, {
      data: { email: TEST_EMAIL, password: TEST_PASSWORD },
    });
    expect(loginRes.status()).toBe(200);
    const loginData = await loginRes.json();
    const token =
      loginData.token ||
      loginData.accessToken ||
      loginData.jwt ||
      (loginData.data && loginData.data.token);
    expect(token).toBeTruthy();

    const res = await request.get(`${TARGET_API_URL}/api/governance/policies`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.status()).toBe(200);
  });
});
