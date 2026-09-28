import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { governanceRouter } from '../../src/routes/admin/governance.routes.js';
import { RBACService } from '../../src/services/rbac.service.js';
import { ReviewQueueService } from '../../src/services/governance/review-queue.service.js';
import { PolicyDriftService } from '../../src/services/compliance/policy-drift.service.js';

const app = express();
app.use(express.json());

// Mock authenticated user context
app.use((req, _res, next) => {
  (req as any).user = { id: 'usr-admin', email: 'admin@system.local', role: 'SUPERADMIN' };
  next();
});

app.use('/api/admin/governance', governanceRouter);

describe('Admin Governance Review & Drift Routes', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(true);
  });

  it('GET /policies/reviews/pending returns queued items and count', async () => {
    vi.spyOn(ReviewQueueService, 'getQueue').mockResolvedValue([
      {
        id: 'app-1',
        policyId: 'pol-1',
        policyName: 'Data Scrubbing',
        category: 'DATA_MASKING',
        severity: 'HIGH',
        version: 1,
        stage: 'SECURITY',
        status: 'PENDING',
        assignedToId: null,
        dueDate: null,
        escalatedAt: null,
        slaStatus: 'ON_TIME',
        createdAt: new Date(),
      },
    ] as any);

    const res = await request(app).get('/api/admin/governance/policies/reviews/pending');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBe(1);
    expect(res.body.data[0].policyName).toBe('Data Scrubbing');
  });

  it('GET /policies/reviews/metrics aggregates workload data', async () => {
    vi.spyOn(ReviewQueueService, 'getWorkloadMetrics').mockResolvedValue({
      totalPending: 5,
      onTimeCount: 3,
      breachedCount: 1,
      escalatedCount: 1,
      byStage: { SECURITY: 2, COMPLIANCE: 2, LEGAL: 1 },
    });

    const res = await request(app).get('/api/admin/governance/policies/reviews/metrics');

    expect(res.status).toBe(200);
    expect(res.body.data.totalPending).toBe(5);
    expect(res.body.data.byStage.SECURITY).toBe(2);
  });

  it('POST /policies/drift/scan detects runtime deviations', async () => {
    vi.spyOn(PolicyDriftService, 'scanForDrift').mockResolvedValue({
      scannedCount: 1,
      driftCount: 1,
      violationsCreated: 1,
      drifts: [
        {
          policyId: 'pol-1',
          policyName: 'Data Scrubbing',
          driftType: 'POLICY_BYPASS',
          expected: { isEnabled: true },
          actual: { isEnabled: false },
          description: 'Enforcement bypass detected',
        },
      ],
    });

    const res = await request(app)
      .post('/api/admin/governance/policies/drift/scan')
      .send({
        targets: [{ id: 'pol-1', action: 'BLOCK', severity: 'HIGH', isEnabled: false }],
      });

    expect(res.status).toBe(200);
    expect(res.body.data.driftCount).toBe(1);
    expect(res.body.data.drifts[0].driftType).toBe('POLICY_BYPASS');
  });
});
