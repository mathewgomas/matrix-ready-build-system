import { test, expect } from '@playwright/test';
test.use({ storageState: { cookies: [], origins: [] } });

test('user can register', async ({ page }) => {
  await page.goto('http://localhost:3000/register');

  await page.fill('input[type="email"]', `user${Date.now()}@test.com`);
  await page.fill('input[type="password"]', 'password123');

  await page.click('button[type="submit"]');

  await page.waitForTimeout(2000);
});
