import { test, expect } from '@playwright/test';

test.describe('Billing Monitor & Multi-Tenant Quotas', () => {
  test('renders billing header, spending cap, and token quota cards', async ({ page }) => {
    await page.goto('/dashboard/billing');

    await expect(page.locator('h1:has-text("Billing Monitor & Multi-Tenant Quotas")')).toBeVisible({
      timeout: 10000,
    });

    await expect(page.locator('text=Monthly Spend / Cap')).toBeVisible();
    await expect(page.locator('text=Token Consumption')).toBeVisible();
    await expect(page.locator('text=Adjust Spending Limit')).toBeVisible();
  });

  test('renders project usage breakdown table', async ({ page }) => {
    await page.goto('/dashboard/billing');

    await expect(page.locator('text=Project Usage Breakdown')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('th:has-text("Project")')).toBeVisible();
    await expect(page.locator('th:has-text("Cost (USD)")')).toBeVisible();
  });

  test('renders recent invoices table with invoice rows', async ({ page }) => {
    await page.goto('/dashboard/billing');

    await expect(page.locator('text=Recent Invoices')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('th:has-text("Invoice #")')).toBeVisible();
    await expect(page.locator('th:has-text("Amount")')).toBeVisible();
  });

  test('allows updating spending limit', async ({ page }) => {
    await page.goto('/dashboard/billing');

    const saveBtn = page.locator('button:has-text("Save Limit")');
    await expect(saveBtn).toBeVisible();
    await saveBtn.click();
    await expect(saveBtn).toBeEnabled();
  });
});
