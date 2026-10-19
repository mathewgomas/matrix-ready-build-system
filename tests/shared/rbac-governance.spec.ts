import { test, expect } from '@playwright/test';

test.describe('RBAC Governance Capability Enforcement', () => {
  test('Non-superadmin cannot access role management API (403 Forbidden)', async ({ page }) => {
    const res = await page.request.get('/api/admin/governance/roles');
    expect(res.status()).toBe(403);
    const body = await res.json();
    expect(body.required).toBe('roles:assign');
  });

  test('Non-superadmin cannot export audit records (403 Forbidden)', async ({ page }) => {
    const res = await page.request.get('/api/admin/governance/audit/export');
    expect(res.status()).toBe(403);
    const body = await res.json();
    expect(body.required).toBe('audit:export');
  });

  test('Non-superadmin UI displays restriction banner on roles console', async ({ page }) => {
    await page.goto('/dashboard/governance/roles');
    await expect(page.getByText('Authorization Restricted')).toBeVisible({ timeout: 15000 });
    await expect(
      page.getByText('Access denied: You do not possess the roles:assign capability.')
    ).toBeVisible();
    await expect(page.getByText('Edit Roles')).not.toBeVisible();
  });
});
