import { test as setup, expect } from '@playwright/test';
import { login } from './helpers/login.js';

const authFile = 'playwright/.auth/free.json';

setup('authenticate as free user', async ({ page }) => {
  // Use environment variables from .env.e2e with fallback
  const email = process.env.E2E_FREE_EMAIL || 'free@demo.com';
  const password = process.env.E2E_FREE_PASSWORD || '123456';

  await login(page, email, password);

  // Verify successful authentication and loaded dashboard state
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.locator('h1')).toBeVisible();

  // Save authenticated cookies and local/session storage
  await page.context().storageState({ path: authFile });
});
