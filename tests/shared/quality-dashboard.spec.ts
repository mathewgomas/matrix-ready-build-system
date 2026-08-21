import { test, expect } from '@playwright/test';

test.describe('Quality Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/quality');
    await expect(page.locator('h1')).toHaveText('Engineering Quality Center', {
      timeout: 15000,
    });
  });

  test('displays the dashboard header and description', async ({ page }) => {
    await expect(page.locator('h1')).toBeVisible();
    await expect(
      page.getByText('Weekly build integrity, test passes, and test coverage metrics')
    ).toBeVisible();
  });

  test('renders all core quality KPI cards', async ({ page }) => {
    const kpiLabels = ['Build Success', 'E2E Pass Rate', 'Code Coverage', 'Total Commits'];

    for (const label of kpiLabels) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }
  });

  test('renders visual analytics charts or empty state', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Code Coverage & Commit Velocity' })
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Pipeline Pass Status (Build / Lint / E2E)' })
    ).toBeVisible();

    // Validates either rendered Recharts container or fallback state
    const hasCharts = await page
      .locator('.recharts-responsive-container')
      .first()
      .isVisible()
      .catch(() => false);
    if (!hasCharts) {
      await expect(page.getByText('No quality data available for selected window.')).toBeVisible();
    }
  });

  test('allows changing time window filter', async ({ page }) => {
    const select = page.locator('select');
    await expect(select).toBeVisible();

    await select.selectOption('12');
    await expect(select).toHaveValue('12');

    await select.selectOption('4');
    await expect(select).toHaveValue('4');
  });

  test('renders weekly breakdown table structure', async ({ page }) => {
    await expect(page.getByText('Weekly Breakdown')).toBeVisible();

    const tableHeaders = ['Week', 'Build', 'Lint', 'E2E Tests', 'Coverage', 'Commits'];
    for (const header of tableHeaders) {
      await expect(page.locator('table thead').getByText(header, { exact: true })).toBeVisible();
    }
  });
});
