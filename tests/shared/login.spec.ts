import { test } from '@playwright/test';

test('debug login', async ({ page }) => {
  await page.goto('/login');

  const body = await page.locator('body').innerText();
});
