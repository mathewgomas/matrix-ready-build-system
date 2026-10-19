import { test, expect } from '@playwright/test';

test.describe('A/B Experimentation Platform Dashboard', () => {
  test('renders header, metrics grid, and experiment cards', async ({ page }) => {
    await page.goto('/dashboard/experimentation');

    await expect(page.locator('h1:has-text("A/B Experimentation & Model Routing")')).toBeVisible({
      timeout: 15000,
    });

    await expect(page.locator('text=Active Experiments')).toBeVisible();
    await expect(page.locator('text=Winning Variants')).toBeVisible();
    await expect(page.locator('text=Average Quality Lift')).toBeVisible();
    await expect(page.locator('text=Inference Cost Reduction')).toBeVisible();
  });

  test('renders active experiment hypothesis and objective', async ({ page }) => {
    await page.goto('/dashboard/experimentation');

    await expect(page.locator('text=Hypothesis')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('text=Optimization Objective')).toBeVisible();
  });

  test('renders variant scorecard table with traffic allocations and models', async ({ page }) => {
    await page.goto('/dashboard/experimentation');

    await page.waitForResponse(
      (response) =>
        response.url().includes('/api/experiments/overview') && response.status() === 200
    );

    await expect(page.locator('text=Multi-Model Variant Scorecard')).toBeVisible({
      timeout: 15000,
    });
    await expect(page.locator('th:has-text("Variant")')).toBeVisible();
    await expect(page.locator('th:has-text("Model")')).toBeVisible();
    await expect(page.locator('th:has-text("Traffic Split")')).toBeVisible();

    await expect(page.locator('td:has-text("gpt-4o")').first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('td:has-text("claude-3-5-sonnet")').first()).toBeVisible({
      timeout: 10000,
    });
  });

  test('allows refreshing telemetry data', async ({ page }) => {
    await page.goto('/dashboard/experimentation');

    const refreshBtn = page.locator('button:has-text("Refresh Telemetry")');
    await expect(refreshBtn).toBeVisible({ timeout: 15000 });

    await refreshBtn.click();
    await expect(refreshBtn).toBeEnabled();
  });
});
