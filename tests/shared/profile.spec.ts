import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test('profile page loads after login', async ({ page }) => {
  await page.goto('/login');

  // Wait for React hydration
  await page.waitForSelector('form[data-hydrated="true"]', { timeout: 10000 });

  await page.fill('input[name="email"]', 'free@demo.com');
  await page.fill('input[name="password"]', '123456');
  await page.click('button[type="submit"]');

  // Wait for post-login dashboard transition
  await page.waitForURL(/dashboard/, { timeout: 15000 });
  await page.waitForLoadState('domcontentloaded');

  // Navigate to profile
  await page.goto('/profile', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL(/profile/);
});
