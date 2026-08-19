import { test as setup, expect } from '@playwright/test';
import { login } from './helpers/login'; // Adjust path if needed

setup('authenticate as free user', async ({ page }) => {
  const email = process.env.E2E_FREE_EMAIL || 'free@demo.com';
  const password = process.env.E2E_FREE_PASSWORD || '123456';

  await login(page, email, password);

  // Debugging output
  await page.screenshot({ path: 'playwright-login-debug.png', fullPage: true });
  console.log('--- PAGE INNER TEXT ---');
  console.log(await page.locator('body').innerText());
  console.log('-----------------------');

  // Hard assertion to ensure login succeeded before persisting auth state
  await expect(page).not.toHaveURL(/\/login/);

  await page.context().storageState({
    path: 'playwright/.auth/free.json',
  });
});
