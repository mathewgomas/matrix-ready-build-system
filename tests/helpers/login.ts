import { Page } from '@playwright/test';

export async function login(page: Page, email: string) {
  await page.goto('/login');

  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', '123456');

  await page.click('button[type="submit"]');

  await page.waitForURL(/dashboard/);
}
