import { test, expect } from '@playwright/test';

const PROTECTED_ROUTES = ['/dashboard', '/profile', '/settings', '/billing', '/admin'];

test.describe('Protected routes (unauthenticated)', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const route of PROTECTED_ROUTES) {
    test(`redirects unauthenticated users from ${route} to /login`, async ({ page }) => {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login/);
    });
  }
});

test.describe('Protected routes (authenticated)', () => {
  for (const route of PROTECTED_ROUTES) {
    test(`allows authenticated users to reach ${route}`, async ({ page }) => {
      await page.goto(route);
      await expect(page).not.toHaveURL(/\/login/);
    });
  }
});

test.describe('Auth state consistency', () => {
  test('Navbar reflects authenticated state on protected pages', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(
      page.getByRole('navigation').getByRole('button', { name: 'Logout' })
    ).toBeVisible();
    await expect(page.locator('text=Login')).not.toBeVisible();
  });
});
