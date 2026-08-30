import { test, expect } from '@playwright/test';

test('user can log out', async ({ page }) => {
  await page.goto('/dashboard');

  await page.getByTestId('logout-button').click();

  const token = await page.evaluate(() => localStorage.getItem('auth_token'));

  expect(token).toBeNull();

  await expect(page).toHaveURL(/login|dashboard/);
});
