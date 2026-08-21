import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test('user can register', async ({ page }) => {
  await page.goto('/register');

  await page.fill('input[placeholder="Name"]', 'Test User');
  await page.fill('input[placeholder="Email"]', `user${Date.now()}@test.com`);
  await page.fill('input[placeholder="Password"]', 'password123');

  const [response] = await Promise.all([
    page.waitForResponse((res) => res.url().includes('/register')),
    page.click('button[type="submit"]'),
  ]);

  expect([200, 201]).toContain(response.status());
  await expect(page.getByText('Registered successfully!')).toBeVisible({ timeout: 5000 });
});
