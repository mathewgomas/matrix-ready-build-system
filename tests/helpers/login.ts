import { Page, expect } from '@playwright/test';

export async function login(page: Page, username: string, password: string) {
  await page.goto('/login', {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });

  // Wait for React to mount and hydrate event listeners
  await page.waitForSelector('form[data-hydrated="true"]', {
    timeout: 10000,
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

  // Wait for client-side navigation to finish
  await page.waitForURL('**/dashboard', { timeout: 15000 });
}
