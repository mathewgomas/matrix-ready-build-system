import { test as setup, expect } from '@playwright/test';
import { login } from './helpers/login.js';

const authFile = 'playwright/.auth/pro.json';

setup('authenticate as pro user', async ({ page }) => {
  const email = process.env.E2E_PRO_EMAIL || 'pro@demo.com';
  const password = process.env.E2E_PRO_PASSWORD || '123456';

  await login(page, email, password);

  // Verify dashboard navigation
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.locator('h1')).toBeVisible();

  // Save authenticated session state for pro test runs
  await page.context().storageState({ path: authFile });
});
