import { test, expect } from '@playwright/test';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

test.describe('Smoke tests', () => {
  test('home page loads', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/.+/);
  });

  test('login page loads', async ({ page }) => {
    await page.goto('/login');

    await expect(page).toHaveURL(/login|dashboard/);
  });

  test('API is reachable', async ({ request }) => {
    const res = await request.post(`${API_URL}/api/auth/login`, {
      data: { email: 'nonexistent@mail.com', password: 'wrong' },
    });
    expect(res.status()).toBeLessThan(500);
  });
});
