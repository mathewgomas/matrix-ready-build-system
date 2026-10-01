import { test, expect } from '@playwright/test';

test.describe('AI Governance & Compliance Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/governance');
  });

  test('displays core metrics, active policies, and review queue', async ({ page }) => {
    // 1. Verify header
    await expect(page.getByRole('heading', { name: /AI Governance & Compliance/i })).toBeVisible();

    // 2. Verify metric KPI cards
    await expect(page.getByTestId('kpi-compliance-score')).toBeVisible();
    await expect(page.getByText('PII Interceptions')).toBeVisible();
    await expect(page.getByText('Active Policies')).toBeVisible();
    await expect(page.getByText('Flagged for Review')).toBeVisible();

    // 3. Verify seeded baseline policies
    await expect(page.getByText('Automated PII Masking & Redaction')).toBeVisible();
    await expect(page.getByText('System Prompt Injection Shield')).toBeVisible();
  });

  test('renders audit events explorer and filters by action', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Audit Event Log Explorer/i })).toBeVisible();

    const actionSelect = page.locator('select').filter({ hasText: /All Actions/i });
    await expect(actionSelect).toBeVisible();

    await actionSelect.selectOption('PII_REDACTED');
    await page.waitForTimeout(500);

    await expect(page.getByText(/Showing \d+ to \d+ of \d+ events/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Previous' })).not.toBeVisible();
  });

  test('filters policy violations by severity', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Recent Policy Violations/i })).toBeVisible();

    const severitySelect = page.locator('select').filter({ hasText: /All Severities/i });
    await expect(severitySelect).toBeVisible();

    await severitySelect.selectOption('CRITICAL');
    await page.waitForTimeout(500);

    await expect(page.getByText(/Showing \d+ to \d+ of \d+ violations/i)).toBeVisible();
  });
});
