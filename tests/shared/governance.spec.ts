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
    await expect(page.getByText('Compliance Score')).toBeVisible();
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
});
