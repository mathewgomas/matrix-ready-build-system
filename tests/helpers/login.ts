import { Page, expect } from '@playwright/test';

export async function login(page: Page, username: string, password: string) {
  await page.goto('/login', {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });

  // Wait for hydration flag if present
  await page.waitForSelector('form[data-hydrated="true"]', {
    timeout: 15000,
  });

  const emailInput = page.locator('input[name="email"]');
  const passwordInput = page.locator('input[name="password"]');
  const submitButton = page.getByRole('button', {
    name: /login|sign in/i,
  });

  await expect(emailInput).toBeVisible();
  await expect(passwordInput).toBeVisible();

  await emailInput.fill(username);
  await passwordInput.fill(password);
  await submitButton.click();
  await page.waitForTimeout(3000);

  console.log('Current URL:', page.url());

  const bodyText = await page.locator('body').innerText();
  console.log(bodyText);
  // Use 'domcontentloaded' or 'commit' with a 30s timeout for cold dev compiles
  await page.waitForURL('**/dashboard', {
    waitUntil: 'domcontentloaded',
    timeout: 30000,
  });
}
