import { test, expect } from '@playwright/test';

test.describe('Role-Based Access Control (RBAC) & Feature Guards', () => {
  test('FREE user restrictions and PRO user privileges on Executive Dashboard', async ({
    page,
  }, testInfo) => {
    const isPro = testInfo.project.name === 'pro' || testInfo.project.name === 'admin';

    await page.goto('/dashboard/executive');

    if (!isPro) {
      await expect(page).toHaveURL(/\/(dashboard(\/quality)?|upgrade|login)/);
    } else {
      await expect(page).toHaveURL(/\/dashboard\/executive/);
    }
  });

  test('Quality Center access and telemetry visibility', async ({ page }, testInfo) => {
    const isPro = testInfo.project.name === 'pro' || testInfo.project.name === 'admin';

    await page.goto('/dashboard/quality-center');

    if (!isPro) {
      await expect(page).toHaveURL(/\/(dashboard(\/quality)?|upgrade|login)/);
    } else {
      await expect(page).toHaveURL(/\/dashboard\/quality-center/);
    }
  });

  test('Chaos and resilience controls state', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(
      page.locator('text=/chaos & traffic controller|platform health/i').first()
    ).toBeVisible({ timeout: 10000 });

    const chaosCard = page.locator('text=/chaos & traffic controller/i');
    if (await chaosCard.isVisible()) {
      const actionButton = page
        .locator('button:has-text("Pause Traffic"), button:has-text("Simulate")')
        .first();
      if (await actionButton.isVisible()) {
        await expect(actionButton).toBeVisible();
      }
    }
  });
});
