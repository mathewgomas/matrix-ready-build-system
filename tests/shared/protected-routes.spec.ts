import { test, expect } from '@playwright/test';

const PROTECTED_ROUTES = ['/dashboard', '/profile', '/settings', '/billing', '/admin'];

test.describe('Protected routes (unauthenticated)', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('redirects unauthenticated users to /login for all protected routes', async ({ page }) => {
    test.setTimeout(90000);

    for (const route of PROTECTED_ROUTES) {
      await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await expect(page).toHaveURL(/\/login/, { timeout: 15000 });
    }
  });
});

test.describe('Protected routes (authenticated)', () => {
  test('allows authenticated users to access protected routes', async ({ page }) => {
    test.setTimeout(90000);

    for (const route of PROTECTED_ROUTES) {
      await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await expect(page).not.toHaveURL(/\/login/, { timeout: 15000 });
    }
  });

  test('Navbar reflects authenticated state on protected pages', async ({ page }) => {
    test.setTimeout(45000);
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded', timeout: 35000 });
    const logoutBtn = page.getByTestId('logout-button');
    await expect(logoutBtn).toBeVisible({ timeout: 20000 });
  });
});
