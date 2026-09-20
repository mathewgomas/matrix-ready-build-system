import { test, expect } from '@playwright/test';

test.describe('RBAC Governance Capability Enforcement', () => {
  test('FREE/PRO authenticated user cannot access role management API (403 Forbidden)', async ({
    request,
  }) => {
    // Uses the authenticated storage state established by setup-pro or setup-free
    const res = await request.get('/api/admin/governance/roles');
    expect(res.status()).toBe(403);
    const body = await res.json();
    expect(body.required).toBe('roles:assign');
  });

  test('FREE/PRO authenticated user cannot export audit records (403 Forbidden)', async ({
    request,
  }) => {
    const res = await request.get('/api/admin/governance/audit/export');
    expect(res.status()).toBe(403);
    const body = await res.json();
    expect(body.required).toBe('audit:export');
  });

  test('FREE/PRO authenticated user sees restriction banner on /dashboard/governance/roles', async ({
    page,
  }) => {
    await page.goto('/dashboard/governance/roles');
    await expect(page.getByText('Authorization Restricted')).toBeVisible();
    await expect(
      page.getByText('Access denied: You do not possess the roles:assign capability.')
    ).toBeVisible();
    await expect(page.getByText('Edit Roles')).not.toBeVisible();
  });
});
