import { test as setup } from '@playwright/test';
import { login } from './helpers/login';

setup('pro login', async ({ page }) => {
  await login(page, 'pro@demo.com');

  await page.context().storageState({
    path: 'playwright/.auth/pro.json',
  });
});
