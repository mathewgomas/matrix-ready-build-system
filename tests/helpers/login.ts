import { Page } from '@playwright/test';

export async function login(page: Page, username: string, password: string) {
  await page.goto('/login');

  await page.locator('input[name="user"]').fill(username);

  await page.locator('input[name="password"]').fill(password);

  await page
    .getByRole('button', {
      name: /log in/i,
    })
    .click();
}
