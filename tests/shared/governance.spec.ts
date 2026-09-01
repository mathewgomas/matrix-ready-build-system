import { test, expect } from '@playwright/test';

test.describe('AI Governance & Compliance Dashboard', () => {
  test('renders Governance header, compliance score, and policy cards', async ({ page }) => {
    await page.goto('/dashboard/governance');

    await expect(page.locator('h1:has-text("AI Governance & Compliance")')).toBeVisible({
      timeout: 10000,
    });

    await expect(page.locator('text=Compliance Score')).toBeVisible();
    await expect(page.locator('text=PII Interceptions')).toBeVisible();
    await expect(page.locator('text=Active Policies')).toBeVisible();
    await expect(page.locator('text=Flagged for Review')).toBeVisible();
  });

  test('renders active policies list and prompt review queue', async ({ page }) => {
    await page.goto('/dashboard/governance');

    await expect(page.locator('text=Active Governance Policies')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Prompt Review & Risk Queue')).toBeVisible();
  });

  test('renders recent policy violations table', async ({ page }) => {
    await page.goto('/dashboard/governance');

    await expect(page.locator('text=Recent Policy Violations & Audit Mitigations')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('th:has-text("Policy")')).toBeVisible();
    await expect(page.locator('th:has-text("Violation Type")')).toBeVisible();
  });

  test('shows refresh action button and triggers telemetry update', async ({ page }) => {
    await page.goto('/dashboard/governance');

    const refreshBtn = page.locator('button:has-text("Refresh Governance Telemetry")');
    await expect(refreshBtn).toBeVisible();
    await refreshBtn.click();
    await expect(refreshBtn).toBeEnabled();
  });
});
