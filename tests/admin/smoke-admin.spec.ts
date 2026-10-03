// tests/admin/smoke-admin.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Admin Privilege Smoke Suite', () => {
  test('POST /api/governance/audits/generate - generates framework report', async ({ request }) => {
    const res = await request.post('/api/governance/audits/generate', {
      data: { framework: 'SOC2' },
    });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.framework).toBe('SOC2');
    expect(body).toHaveProperty('overallScore');
    expect(body).toHaveProperty('policySummary');
    expect(body).toHaveProperty('findings');
  });

  test('GET /api/governance/audits/:id/export - exports report to CSV', async ({ request }) => {
    const auditsRes = await request.get('/api/governance/audits', { timeout: 30000 });
    expect(auditsRes.ok()).toBeTruthy();
    const audits = await auditsRes.json();

    if (Array.isArray(audits) && audits.length > 0) {
      const exportRes = await request.get(
        `/api/governance/audits/${audits[0].id}/export?format=csv`
      );
      expect(exportRes.status()).toBe(200);
      expect(exportRes.headers()['content-type']).toContain('text/csv');
    }
  });

  test('POST /api/governance/automation/run - executes compliance sweep', async ({ request }) => {
    const res = await request.post('/api/governance/automation/run');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
  });
});
