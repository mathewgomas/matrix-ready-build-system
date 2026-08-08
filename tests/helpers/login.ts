import { expect, type Page } from '@playwright/test';

export async function login(page: Page, email: string, pass: string) {
  await page.goto('/login');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', pass);
  await page.click('button[type="submit"]');

  await page.waitForURL(/\/dashboard/, { waitUntil: 'domcontentloaded', timeout: 15000 });

  // Ensure dashboard container or URL path is ready
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(
    page.getByRole('heading', {
      name: /model integration dashboard/i,
    })
  ).toBeVisible({ timeout: 10000 });
}
