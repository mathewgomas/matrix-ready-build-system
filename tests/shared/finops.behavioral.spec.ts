import { test, expect } from '@playwright/test';

test.describe('FinOps Dashboard - Behavioral & Contract Coverage', () => {
  // 1. Verify FinOps API Contract & Response Status
  test('navigating to /dashboard/finops triggers successful API fetch', async ({ page }) => {
    const overviewResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/finops/overview') && res.status() === 200
    );

    await page.goto('/dashboard/finops');
    const response = await overviewResponsePromise;
    const body = await response.json();

    expect(body).toHaveProperty('currentMonthSpendUsd');
    expect(body).toHaveProperty('models');
    expect(body).toHaveProperty('tenants');
  });

  // 2. Verify Tables Contain Rendered Rows (Seed verification)
  test('renders seeded data inside Model Attribution and Profitability tables', async ({
    page,
  }) => {
    await page.goto('/dashboard/finops');

    await page.waitForSelector('table');

    const tableRows = page.locator('table tbody tr');
    await expect(tableRows.first()).toBeVisible({ timeout: 5000 });

    const count = await tableRows.count();
    expect(count).toBeGreaterThan(0);
  });

  // 3. Validate KPI Values Against Zero/Empty Fallbacks
  test('validates KPI cards display non-zero financial metrics', async ({ page }) => {
    await page.goto('/dashboard/finops');

    await expect(page.locator('text=Current Month Spend').first()).toBeVisible();

    // Match primary currency metrics starting with '$' (e.g. '$47.57')
    const primarySpendMetric = page.locator('text=/^\\$\\s*[1-9]\\d*(\\.\\d{2})?/').first();
    await expect(primarySpendMetric).toBeVisible({ timeout: 5000 });

    const text = await primarySpendMetric.innerText();
    expect(text.trim()).toMatch(/^\$\s*[1-9]\d*(\.\d{2})?/);
  });

  // 4. Verify Refresh Causes Active Network Invalidation
  test('clicking refresh triggers revalidation network request', async ({ page }) => {
    await page.goto('/dashboard/finops');

    const refreshButton = page.getByRole('button', { name: /refresh/i });
    await expect(refreshButton).toBeVisible();

    const refreshResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/finops') && res.status() === 200,
      { timeout: 7000 }
    );

    await refreshButton.click();
    await refreshResponsePromise;
  });

  // 5. Test Navigation Transitions & Route Integrity
  test('preserves valid navigation context across dashboard modules', async ({ page }) => {
    await page.goto('/dashboard/finops');
    await expect(page).toHaveURL(/\/dashboard\/finops/);

    const navToGovernance = page.getByRole('link', { name: /governance/i });
    if (await navToGovernance.isVisible()) {
      await navToGovernance.click();
      await expect(page).toHaveURL(/\/dashboard\/governance/);
    }
  });

  // 6. Test Empty-State Resilience (Graceful Degradation)
  test('handles zero-state datasets without uncaught exceptions or UI collapse', async ({
    page,
  }) => {
    await page.route('**/api/finops/overview', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          currentMonthSpendUsd: 0,
          projectedMonthSpendUsd: 0,
          budgetBurnRate: 0,
          avgCostPerInferenceUsd: 0,
          blendedGrossMarginPct: 0,
          activeAnomalies: 0,
          models: [],
          tenants: [],
          dailySpendTrajectory: [],
        }),
      });
    });

    await page.goto('/dashboard/finops');

    await expect(page.locator('body')).not.toContainText('Application error');
    await expect(page.locator('body')).not.toContainText('Internal Server Error');
  });

  // 7. Test Error-State Handling (500 Fault Tolerance)
  test('renders error state or toast feedback on 500 API failure', async ({ page }) => {
    await page.route('**/api/finops/overview', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal Server Error' }),
      });
    });

    await page.goto('/dashboard/finops');

    const errorIndicator = page
      .locator('[role="alert"], :has-text("Failed to load"), :has-text("Error")')
      .first();
    await expect(errorIndicator).toBeVisible({ timeout: 5000 });
  });
});
