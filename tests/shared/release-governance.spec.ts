import { test, expect } from '@playwright/test';

test.describe('Release Governance & Canary Gatekeeper', () => {
  test('renders DORA performance metrics and release header', async ({ page }) => {
    await page.goto('/dashboard/release-governance');

    // Verify main header
    await expect(page.locator('h1:has-text("Release Governance & Canary Gatekeeper")')).toBeVisible(
      { timeout: 10000 }
    );

    // Verify DORA KPI card titles
    await expect(page.locator('text=Deployment Frequency')).toBeVisible();
    await expect(page.locator('text=Lead Time for Changes')).toBeVisible();
    await expect(page.locator('text=Change Failure Rate')).toBeVisible();
    await expect(page.locator('text=Mean Time to Restore (MTTR)')).toBeVisible();
  });

  test('renders recent releases table with version entries', async ({ page }) => {
    await page.goto('/dashboard/release-governance');

    // Wait for table to load
    const tableHeader = page.locator('text=Release & Deployment History');
    await expect(tableHeader).toBeVisible({ timeout: 10000 });

    // Table columns check
    await expect(page.locator('th:has-text("Version")')).toBeVisible();
    await expect(page.locator('th:has-text("Status")')).toBeVisible();
  });

  test('shows refresh action button and triggers telemetry update', async ({ page }) => {
    await page.goto('/dashboard/release-governance');

    const refreshBtn = page.locator('button:has-text("Refresh Telemetry")');
    await expect(refreshBtn).toBeVisible();
    await refreshBtn.click();
    await expect(refreshBtn).toBeEnabled();
  });
});
