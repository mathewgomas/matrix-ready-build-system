import { test as setup, expect } from '@playwright/test';
import { login } from './helpers/login';

setup('pro login', async ({ page }) => {
  await login(page, 'pro@demo.com', '123456');

  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.locator('h1')).toBeVisible();

  await page.context().storageState({ path: 'playwright/.auth/pro.json' });
});
