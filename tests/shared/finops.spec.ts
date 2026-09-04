import { test, expect } from '@playwright/test';

test.describe('FinOps & Unit Economics Behavioral E2E', () => {
  test.beforeEach(async ({ page }) => {
    // Intercept API response to ensure backend contract fulfills
    await page.route('**/api/finops/overview', async (route) => {
      await route.continue();
    });
  });

  test('overview API returns 200 and drives populated KPI cards', async ({ page }) => {
    const overviewPromise = page.waitForResponse(
      (res) => res.url().includes('/api/finops/overview') && res.status() === 200
    );

    await page.goto('/dashboard/finops');
    const response = await overviewPromise;
    const body = await response.json();

    // Verify response structure
    expect(body).toHaveProperty('currentMonthSpendUsd');
    expect(body).toHaveProperty('blendedGrossMarginPct');

    // KPI cards render actual data (not fallback empty placeholders)
    const spendCard = page.locator('text=Current Month Spend').locator('..');
    await expect(spendCard).toBeVisible();
    await expect(spendCard).not.toHaveText(/\$0\.00$/);
  });

  test('tables render populated rows from seeded data', async ({ page }) => {
    await page.goto('/dashboard/finops');

    // Model Attribution Table has at least one populated row
    const modelTable = page.locator('table').first();
    await expect(modelTable.locator('tbody tr').first()).toBeVisible();

    // Verify row content contains real values (e.g. OpenAI / Anthropic / Google)
    const firstRowText = await modelTable.locator('tbody tr').first().innerText();
    expect(firstRowText.length).toBeGreaterThan(5);
  });

  test('refresh button triggers network revalidation', async ({ page }) => {
    await page.goto('/dashboard/finops');

    const refreshResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/finops/overview') && res.status() === 200
    );

    const refreshBtn = page.getByRole('button', { name: /refresh/i });
    await expect(refreshBtn).toBeVisible();
    await refreshBtn.click();

    await refreshResponsePromise;
  });

  test('handles empty state without crashing', async ({ page }) => {
    // Mock empty payload
    await page.route('**/api/finops/overview', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          currentMonthSpendUsd: 0,
          projectedMonthSpendUsd: 0,
          avgCostPerInferenceUsd: 0,
          blendedGrossMarginPct: 0,
          models: [],
          tenants: [],
        }),
      })
    );

    await page.goto('/dashboard/finops');

    // Should load the layout and show zeroed or empty states, not crash
    await expect(page.getByRole('heading', { name: /Cost Intelligence & FinOps/i })).toBeVisible();
    await expect(page.locator('text=Application error')).not.toBeVisible();
  });

  test('handles backend 500 failure gracefully', async ({ page }) => {
    // Mock upstream 500 error
    await page.route('**/api/finops/overview', (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal Server Error' }),
      })
    );

    await page.goto('/dashboard/finops');

    // Ensure error banner / fallback message appears and page doesn't blank out
    await expect(
      page.locator('text=Failed to load').or(page.locator('text=Error')).first()
    ).toBeVisible();
  });
});
