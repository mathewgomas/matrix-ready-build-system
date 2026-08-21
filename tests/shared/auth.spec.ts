import { test, expect } from '@playwright/test';

// Reset storage state so this test starts logged out
test.use({ storageState: { cookies: [], origins: [] } });

test('user can login', async ({ page }) => {
  await page.goto('/login');

  // Wait for React to finish hydrating
  await page.waitForSelector('form[data-hydrated="true"]', { timeout: 10000 });

  await page.fill('input[type="email"]', 'free@demo.com');
  await page.fill('input[type="password"]', '123456');

  const [response] = await Promise.all([
    page.waitForResponse((res) => res.url().includes('/api/auth/login')),
    page.click('button[type="submit"]'),
  ]);

  expect(response.status()).toBe(200);

  // Assert successful transition to dashboard
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
});
