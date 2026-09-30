import { test, expect } from '@playwright/test';

test.describe('Governance Analytics & Reporting Platform', () => {
  test.beforeEach(async ({ page }) => {
    // Intercept backend analytics endpoints with fixture payloads
    await page.route('**/api/admin/governance/analytics/posture', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            complianceScore: 92,
            auditReadiness: 96,
            openViolations: 4,
            mttrHours: 18.4,
            policyCoverage: 89,
            driftFrequency30d: 4,
            driftFrequency60d: 11,
            driftFrequency90d: 19,
          },
        }),
      });
    });

    await page.route('**/api/admin/governance/analytics/reviews*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            window: '90d',
            onTimeReviews: 137,
            breachedReviews: 11,
            slaCompliance: 92.6,
            averageReviewHours: 22.4,
          },
        }),
      });
    });

    await page.goto('/dashboard/governance');
  });

  test('renders executive summary narrative', async ({ page }) => {
    const narrative = page.getByTestId('executive-narrative');
    await expect(narrative).toBeVisible();
    await expect(narrative).toContainText('Governance posture is healthy');
  });

  test('renders all 5 core posture KPI metrics', async ({ page }) => {
    const complianceCard = page.getByTestId('kpi-compliance-score');
    await expect(complianceCard).toBeVisible();
    await expect(complianceCard).toContainText('92%');

    const readinessCard = page.getByTestId('kpi-audit-readiness');
    await expect(readinessCard).toBeVisible();
    await expect(readinessCard).toContainText('96%');

    const violationsCard = page.getByTestId('kpi-open-violations');
    await expect(violationsCard).toBeVisible();
    await expect(violationsCard).toContainText('4');

    const mttrCard = page.getByTestId('kpi-mttr');
    await expect(mttrCard).toBeVisible();
    await expect(mttrCard).toContainText('18.4 hrs');

    const slaCard = page.getByTestId('kpi-sla-compliance');
    await expect(slaCard).toBeVisible();
    await expect(slaCard).toContainText('92.6%');
  });

  test('renders drift and SLA trend visualizations', async ({ page }) => {
    await expect(page.getByTestId('drift-trend-card')).toBeVisible();
    await expect(page.getByTestId('sla-trend-card')).toBeVisible();
  });

  test('triggers analytics refresh on demand', async ({ page }) => {
    const [request] = await Promise.all([
      page.waitForRequest((req) => req.url().includes('/api/admin/governance/analytics/posture')),
      page.getByRole('button', { name: 'Refresh Analytics' }).click(),
    ]);

    expect(request.method()).toBe('GET');
  });
});
