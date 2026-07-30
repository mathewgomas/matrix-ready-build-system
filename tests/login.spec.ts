import { test } from '@playwright/test';

test('debug login', async ({ page }) => {
  await page.goto('http://localhost:3000/login');

  const body = await page.locator('body').innerText();
});
