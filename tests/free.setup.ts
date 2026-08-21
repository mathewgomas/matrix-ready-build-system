import { test as setup, expect } from '@playwright/test';
import { login } from './helpers/login';

setup('authenticate as free user', async ({ page }) => {
  await login(page, 'free@demo.com', '123456');

  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.locator('h1')).toBeVisible();

  await page.context().storageState({ path: 'playwright/.auth/free.json' });
});
