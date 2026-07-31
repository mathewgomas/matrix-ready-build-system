import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test('profile page loads after login', async ({ page }) => {
  await page.goto('http://localhost:3000/login');
  await page.fill('input[type="email"]', 'free@demo.com');
  await page.fill('input[type="password"]', '123456');
  await page.click('button[type="submit"]');
  await page.waitForURL(/dashboard/);
  await page.goto('http://localhost:3000/profile');
  await expect(page).toHaveURL(/profile/);
});
