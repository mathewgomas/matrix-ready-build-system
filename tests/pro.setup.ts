import { test as setup } from '@playwright/test';
import { login } from './helpers/login';

setup('pro login', async ({ page }) => {
  const email = process.env.E2E_PRO_EMAIL!;
  const password = process.env.E2E_PRO_PASSWORD!;

  await login(page, email, password);

  console.log('URL after login:', page.url());
  console.log('Cookies:', await page.context().cookies());

  console.log(
    await page.evaluate(() => ({
      localStorage: { ...localStorage },
      sessionStorage: { ...sessionStorage },
    }))
  );

  await page.context().storageState({
    path: 'playwright/.auth/pro.json',
  });
});
