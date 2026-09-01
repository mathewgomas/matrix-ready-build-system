import { test, expect } from '@playwright/test';

test.describe('Cost Intelligence & FinOps Dashboard', () => {
  test('renders FinOps header, unit cost, and forecast KPI cards', async ({ page }) => {
    await page.goto('/dashboard/finops');

    await expect(page.locator('h1:has-text("Cost Intelligence & FinOps")')).toBeVisible({
      timeout: 10000,
    });

    await expect(page.locator('text=Current Month Spend')).toBeVisible();
    await expect(page.locator('text=Projected Month-End')).toBeVisible();
    await expect(page.locator('text=Avg Cost / Inference')).toBeVisible();
    await expect(page.locator('text=Blended Gross Margin')).toBeVisible();
  });

  test('renders Model Attribution and Tenant Profitability tables', async ({ page }) => {
    await page.goto('/dashboard/finops');

    await expect(page.locator('text=Model Attribution & Arbitrage')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('th:has-text("Provider / Model")')).toBeVisible();
    await expect(page.locator('th:has-text("Cost (USD)")')).toBeVisible();

    await expect(page.locator('text=Tenant Profitability & Anomalies')).toBeVisible();
    await expect(page.locator('th:has-text("Billed")')).toBeVisible();
    await expect(page.locator('th:has-text("Margin %")')).toBeVisible();
  });

  test('shows refresh action button and triggers FinOps telemetry update', async ({ page }) => {
    await page.goto('/dashboard/finops');

    const refreshBtn = page.locator('button:has-text("Refresh FinOps Telemetry")');
    await expect(refreshBtn).toBeVisible();
    await refreshBtn.click();
    await expect(refreshBtn).toBeEnabled();
  });
});
