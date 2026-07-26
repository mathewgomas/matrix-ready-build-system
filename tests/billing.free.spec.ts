import { test, expect } from '@playwright/test';

test.beforeEach(async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'free', 'Free project only');
});

test('free user billing page', async ({ page }) => {
  await page.goto('/billing');

  await expect(page).toHaveURL(/billing/);
});
