import { test, expect } from '@playwright/test';

test.beforeEach(async ({}, testInfo) => {});

test('pro user billing page', async ({ page }) => {
  await page.goto('/billing');

  await expect(page).toHaveURL(/billing/);
});
