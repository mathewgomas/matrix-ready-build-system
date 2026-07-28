import { test as setup } from '@playwright/test';
import { login } from './helpers/login';

setup('free login', async ({ page }) => {
  await login(page, 'free@demo.com');

  await page.context().storageState({
    path: 'playwright/.auth/free.json',
  });
});
