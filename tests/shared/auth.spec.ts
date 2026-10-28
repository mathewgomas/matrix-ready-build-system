import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test('user can login', async ({ page }) => {
  await page.goto('/login', { waitUntil: 'domcontentloaded' });

  // Ensure client React hydration has completed and event handlers are attached
  const form = page.locator('form');
  await form.waitFor({ state: 'visible' });
  await page.waitForSelector('form[data-hydrated="true"]', { timeout: 30000 });

  await page.fill('input[type="email"]', 'free@demo.com');
  await page.fill('input[type="password"]', '123456');

  const [response] = await Promise.all([
    page.waitForResponse(
      (res) => res.url().includes('/api/auth/login') && res.request().method() === 'POST'
    ),
    page.click('button[type="submit"]'),
  ]);

  expect(response.status()).toBe(200);
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
});
