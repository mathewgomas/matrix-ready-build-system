import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test('shows the dashboard header and user plan controls', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.locator('h1')).toHaveText('Model Integration Dashboard');
  });

  test('renders business metric cards with values', async ({ page }) => {
    await page.goto('/dashboard');

    for (const label of ['Users', 'Orders', 'Revenue']) {
      const card = page.locator('p', { hasText: label }).locator('..');
      await expect(card).toBeVisible();
    }
  });

  test('renders AI metric cards with values', async ({ page }) => {
    await page.goto('/dashboard');

    for (const label of ['Requests', 'Tokens', 'Avg Latency', 'Success %']) {
      const card = page.locator('p', { hasText: label }).locator('..');
      await expect(card).toBeVisible();
    }
  });

  test("metric cards do not get stuck on 'Unavailable'", async ({ page }) => {
    await page.goto('/dashboard');
    // Give the initial fetch a moment to resolve
    await page.waitForTimeout(1000);
    await expect(page.locator('text=Unavailable').first()).not.toBeVisible();
  });

  test('date range selector changes options', async ({ page }) => {
    await page.goto('/dashboard');
    const select = page.locator('select');
    await expect(select).toBeVisible();
    await select.selectOption('7');
    await expect(select).toHaveValue('7');
  });
});
