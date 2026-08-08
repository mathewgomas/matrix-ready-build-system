import { test as setup } from '@playwright/test';
import { login } from './helpers/login';

setup('pro login', async ({ page }) => {
  const email = process.env.E2E_PRO_EMAIL || process.env.PRO_USER_EMAIL || 'pro@example.com';
  const password = process.env.E2E_PRO_PASSWORD || process.env.PRO_USER_PASSWORD || 'password123';

  if (!email || !password) {
    throw new Error('E2E_PRO_EMAIL or E2E_PRO_PASSWORD is not defined in .env.e2e');
  }

  await login(page, email, password);
  await page.context().storageState({ path: 'playwright/.auth/pro.json' });
});
