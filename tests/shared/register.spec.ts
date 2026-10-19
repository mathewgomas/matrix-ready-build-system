import { test, expect } from '@playwright/test';

test.use({
  storageState: {
    cookies: [],
    origins: [],
  },
});

test('register redirects to signup', async ({ page }) => {
  await page.goto('/register', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL(/\/signup/, { timeout: 15000 });
});
