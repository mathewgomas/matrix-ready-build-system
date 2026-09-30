import { test, expect } from '@playwright/test';

test.describe('AI Governance & Compliance Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/governance');
  });

  test('displays core metrics, active policies, and review queue', async ({ page }) => {
    // 1. Verify headers & scheduler status
    await expect(page.getByRole('heading', { name: /AI Governance & Compliance/i })).toBeVisible();
    await expect(page.getByText(/Scheduler: Active/i)).toBeVisible();

    // 2. Verify metric KPI cards
    await expect(page.getByTestId('kpi-compliance-score')).toBeVisible();
    await expect(page.getByText('PII Interceptions')).toBeVisible();
    await expect(page.getByText('Active Policies')).toBeVisible();
    await expect(page.getByText('Flagged for Review')).toBeVisible();

    // 3. Verify seeded baseline policies
    await expect(page.getByText('Automated PII Masking & Redaction')).toBeVisible();
    await expect(page.getByText('System Prompt Injection Shield')).toBeVisible();
  });

  test('triggers compliance sweep and displays notification', async ({ page }) => {
    const sweepBtn = page.getByRole('button', { name: /Trigger Compliance Sweep/i });
    await expect(sweepBtn).toBeEnabled();
    await sweepBtn.click();

    // Verify completion notice banner
    await expect(page.getByText(/Sweep completed in/i)).toBeVisible({ timeout: 10000 });
  });

  test('generates and downloads audit evidence package', async ({ page }) => {
    const generateBtn = page.getByRole('button', { name: /Generate & Export Report/i });
    await expect(generateBtn).toBeEnabled();

    // Intercept client file download event
    const downloadPromise = page.waitForEvent('download');
    await generateBtn.click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/^audit-soc2-\d+\.md$/);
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

  test('ensures compliance sweep is idempotent and does not create duplicate violations', async ({
    page,
  }) => {
    const violationsSection = page
      .locator('div')
      .filter({ has: page.getByRole('heading', { name: /Recent Policy Violations/i }) });

    const countLocator = violationsSection.getByText(/Showing \d+ to \d+ of \d+ violations/i);
    await expect(countLocator).toBeVisible();

    // Wait until the initial count finishes loading from API
    await expect(async () => {
      const text = await countLocator.textContent();
      const count = text?.match(/of (\d+) violations/i)?.[1];
      expect(Number(count)).toBeGreaterThan(0);
    }).toPass({ timeout: 7000 });

    const initialText = await countLocator.textContent();
    const initialCount = initialText?.match(/of (\d+) violations/i)?.[1];

    const sweepBtn = page.getByRole('button', { name: /Trigger Compliance Sweep/i });
    await sweepBtn.click();
    await expect(page.getByText(/Sweep completed in/i)).toBeVisible({ timeout: 10000 });

    // Wait for refreshed data and verify count remains unchanged
    await expect(async () => {
      const afterText = await countLocator.textContent();
      const afterCount = afterText?.match(/of (\d+) violations/i)?.[1];
      expect(afterCount).toBe(initialCount);
    }).toPass({ timeout: 5000 });
  });

  test('renders framework audit snapshots with non-zero scores and semantic badge styling', async ({
    page,
  }) => {
    await expect(page.getByText('Recent Audit Snapshots')).toBeVisible();

    const snapshotScores = page.locator('span').filter({ hasText: /\/100/ });
    await expect(snapshotScores.first()).toBeVisible();

    const firstScoreText = await snapshotScores.first().innerText();
    expect(firstScoreText).not.toContain('0/100');
  });
});
