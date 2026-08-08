import { test as setup } from '@playwright/test';
import { login } from './helpers/login';

setup('free login', async ({ page }) => {
  const email = process.env.E2E_FREE_EMAIL || process.env.FREE_USER_EMAIL || 'free@example.com';
  const password = process.env.E2E_FREE_PASSWORD || process.env.FREE_USER_PASSWORD || 'password123';

  if (!email || !password) {
    throw new Error('E2E_FREE_EMAIL or E2E_FREE_PASSWORD is not defined in .env.e2e');
  }

  await login(page, email, password);
  await page.context().storageState({ path: 'playwright/.auth/free.json' });
});
