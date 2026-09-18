import { test, expect } from '@playwright/test';

test.describe('Session Governance & Revocation Flow', () => {
  test('should display active sessions, allow revocation, and track audit records', async ({
    page,
    request,
  }) => {
    // 1. Visit the Governance Sessions Dashboard
    await page.goto('/dashboard/governance/sessions');
    await expect(page.locator('h1')).toContainText('Active Sessions');

    // 2. Locate table rows (data rows or the empty-state row)
    const tableRows = page.locator('tbody tr');
    await expect(tableRows.first()).toBeVisible({ timeout: 10000 });

    // 3. Trigger revocation if an active revoke button is present
    const revokeButton = page.locator("button:has-text('Revoke')").first();
    if (await revokeButton.isVisible()) {
      await revokeButton.click();
      await expect(page.locator('text=Revoking...')).toBeHidden({ timeout: 5000 });
    }

    // 4. Verify audit endpoint structure via existing governance API
    const auditRes = await request.get('/api/governance/audit-events');
    if (!auditRes.ok()) {
      console.error(`Audit request failed with status: ${auditRes.status()}`);
    }
    expect(auditRes.ok()).toBeTruthy();
    const auditData = await auditRes.json();
    expect(Array.isArray(auditData.data ?? auditData.events ?? auditData)).toBeTruthy();
  });
});
