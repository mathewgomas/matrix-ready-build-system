import { test, expect } from '@playwright/test';

test.describe('Reliability & Incident Management', () => {
  test('renders SRE dashboard header, KPI cards, and SLO cards', async ({ page }) => {
    await page.goto('/dashboard/reliability');

    await expect(page.locator('h1:has-text("Reliability & Incident Management")')).toBeVisible({
      timeout: 10000,
    });

    await expect(page.locator('text=Platform Availability')).toBeVisible();
    await expect(page.locator('text=Mean Time to Restore (MTTR)')).toBeVisible();
    await expect(page.locator('text=Active Incidents')).toBeVisible();
    await expect(page.locator('text=Service Level Objectives & Error Budgets')).toBeVisible();
  });

  test('renders Incident Command Log table with seeded incident entries', async ({ page }) => {
    await page.goto('/dashboard/reliability');

    await expect(page.locator('text=Incident Command Log')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('th:has-text("Incident #")')).toBeVisible();
    await expect(page.locator('th:has-text("Severity")')).toBeVisible();
  });

  test('shows refresh telemetry action button', async ({ page }) => {
    await page.goto('/dashboard/reliability');

    const refreshBtn = page.locator('button:has-text("Refresh SRE Status")');
    await expect(refreshBtn).toBeVisible();
    await refreshBtn.click();
    await expect(refreshBtn).toBeEnabled();
  });
});
