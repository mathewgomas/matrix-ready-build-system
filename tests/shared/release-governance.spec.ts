import { test, expect } from '@playwright/test';

test.describe('Release Governance & Canary Gatekeeper', () => {
  test.setTimeout(90000); // Allow cold compilation on WSL2

  test('renders dashboard, releases table, and allows telemetry refresh', async ({ page }) => {
    await page.goto('/dashboard/release-governance', {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });

    const heading = page.locator('h1:has-text("Release Governance & Canary Gatekeeper")');
    await expect(heading).toBeVisible({ timeout: 30000 });

    const tableHeader = page.locator('text=Release & Deployment History');
    await expect(tableHeader).toBeVisible({ timeout: 25000 });

    const refreshBtn = page.locator('button', { hasText: /Refresh/i });
    await expect(refreshBtn).toBeVisible({ timeout: 15000 });
    await expect(refreshBtn).toBeEnabled({ timeout: 15000 });

    await refreshBtn.click({ noWaitAfter: true });
    await expect(refreshBtn).toBeVisible({ timeout: 15000 });
  });
});
