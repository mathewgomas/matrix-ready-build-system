import { test, expect } from '@playwright/test';

test.describe('RBAC Governance Capability Enforcement', () => {
  test('PRO user cannot export audit records (403 Forbidden)', async ({ request }) => {
    const res = await request.get('/api/admin/governance/audit/export', {
      headers: {
        'x-test-role': 'PRO',
      },
    });

    expect(res.status()).toBe(403);
    const body = await res.json();
    expect(body.required).toBe('audit:export');
  });

  test('ADMIN user cannot assign roles or access role management (403 Forbidden)', async ({
    request,
  }) => {
    const res = await request.get('/api/admin/governance/roles', {
      headers: {
        'x-test-role': 'ADMIN',
      },
    });

    expect(res.status()).toBe(403);
    const body = await res.json();
    expect(body.required).toBe('roles:assign');
  });

  test('SUPERADMIN user can read roles and capability mappings', async ({ request }) => {
    const res = await request.get('/api/admin/governance/roles', {
      headers: {
        'x-test-role': 'SUPERADMIN',
      },
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.roles)).toBe(true);
  });
});
