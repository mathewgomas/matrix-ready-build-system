import { test } from '@playwright/test';

test('Dashboard Validation', async ({ page }) => {
  await page.goto('http://localhost:3000/login');

  console.log(await page.title());

  await page.screenshot({
    path: 'login-page.png',
    fullPage: true,
  });
});
