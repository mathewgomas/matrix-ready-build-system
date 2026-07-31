import { test, expect } from '@playwright/test';

test('user can log out', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).not.toHaveURL(/\/login/);

  await page.click('text=Logout');

  await expect(page).toHaveURL(/\/login/);
});
