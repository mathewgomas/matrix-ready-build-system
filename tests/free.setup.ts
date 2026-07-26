import { test as setup } from '@playwright/test';

setup('free login', async ({ page }) => {
  await page.goto('/login');

  await page.fill('input[type="email"]', 'free@demo.com');
  await page.fill('input[type="password"]', '123456');

  await page.click('button[type="submit"]');

  await page.waitForURL(/dashboard/);

  await page.context().storageState({
    path: 'playwright/.auth/free.json',
  });
});
