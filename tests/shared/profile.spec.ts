import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test('profile page loads after login', async ({ page }) => {
  await page.goto('/login');

  // Wait for React hydration
  await page.waitForSelector('form[data-hydrated="true"]', { timeout: 10000 });

  await page.fill('input[name="email"]', 'free@demo.com');
  await page.fill('input[name="password"]', '123456');
  await page.click('button[type="submit"]');

  await page.waitForURL(/dashboard/, { timeout: 15000 });

  await page.goto('/profile');
  await expect(page).toHaveURL(/profile/);
});
