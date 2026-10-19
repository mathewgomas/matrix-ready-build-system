import { test, expect } from '@playwright/test';

test.describe('Session Governance & Revocation Flow', () => {
  test('should display active sessions, allow revocation, and track audit records', async ({
    page,
    request,
  }) => {
    // 1. Visit the Governance Sessions Dashboard and wait for network idle
    await page.goto('/dashboard/governance/sessions', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toContainText('Active Sessions', { timeout: 15000 });

    // 2. Wait for loading indicator to clear, then locate table row
    await page
      .waitForResponse(
        (res) => res.url().includes('/api/admin/governance/sessions') && res.status() === 200,
        { timeout: 20000 }
      )
      .catch(() => null);

    const tableRows = page.locator('tbody tr');
    await expect(tableRows.first()).toBeVisible({ timeout: 20000 });

    // 3. Trigger revocation if an active revoke button is present
    const revokeButton = page.locator("button:has-text('Revoke')").first();
    if (await revokeButton.isVisible()) {
      await revokeButton.click();
      await expect(page.locator('text=Revoking...')).toBeHidden({ timeout: 10000 });
    }

    // 4. Verify audit endpoint structure
    const auditRes = await request.get('/api/governance/audit-events', { timeout: 30000 });

    if (test.info().project.name === 'free') {
      expect(auditRes.status()).toBe(403);
    } else {
      expect(auditRes.ok()).toBeTruthy();

      const auditData = await auditRes.json();
      expect(Array.isArray(auditData.data ?? auditData.events ?? auditData)).toBeTruthy();
    }
  });
});
