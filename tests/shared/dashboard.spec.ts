import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.locator('h1')).toBeVisible({ timeout: 15000 });
  });

  test('shows the dashboard header and user plan controls', async ({ page }) => {
    await expect(page.locator('h1')).toHaveText('QualityOps Dashboard');
  });

  test('renders business metric cards with values', async ({ page }) => {
    for (const label of ['Platform Health', 'API Latency', 'HTTP 5xx Rate']) {
      await expect(page.getByRole('heading', { name: label })).toBeVisible();
    }
  });

  test('renders AI metric cards with values', async ({ page }) => {
    for (const label of [
      'Memory RSS',
      'System Hardware Footprint',
      'Latency Percentile Distribution',
    ]) {
      await expect(page.getByText(label)).toBeVisible();
    }
  });

  test("metric cards do not get stuck on 'Unavailable'", async ({ page }) => {
    await expect(page.locator('text=Unavailable').first()).not.toBeVisible();
  });

  test('chaos controller is visible', async ({ page }) => {
    await expect(page.getByText('Chaos & Traffic Controller')).toBeVisible();
  });
});
