import { Page, expect } from '@playwright/test';

export async function login(page: Page, username: string, password: string) {
  await page.goto('/login', {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });

  // Ensure client component has mounted and attached React event handlers
  await page.waitForSelector('form[data-hydrated="true"]', {
    timeout: 20000,
  });

  const emailInput = page.locator('input[name="email"], input[type="email"]');
  const passwordInput = page.locator('input[name="password"], input[type="password"]');
  const submitButton = page.getByRole('button', {
    name: /sign in|login/i,
  });

  await expect(emailInput).toBeVisible({ timeout: 15000 });
  await expect(passwordInput).toBeVisible({ timeout: 15000 });

  await emailInput.fill(username);
  await passwordInput.fill(password);

  await Promise.all([
    page.waitForURL('**/dashboard', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    }),
    submitButton.click(),
  ]);

  await page.waitForURL('**/dashboard', {
    waitUntil: 'domcontentloaded',
    timeout: 30000,
  });
}
