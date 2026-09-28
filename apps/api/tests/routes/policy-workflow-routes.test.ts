import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { governanceRouter } from '../../src/routes/admin/governance.routes.js';
import { RBACService } from '../../src/services/rbac.service.js';
import {
  PolicyWorkflowService,
  PolicyWorkflowError,
  PolicyStatus,
} from '../../src/services/governance/policy-workflow.service.js';

const app = express();
app.use(express.json());

// Mock authenticated user context
app.use((req, _res, next) => {
  (req as any).user = { id: 'usr-admin', email: 'admin@system.local', role: 'SUPERADMIN' };
  next();
});

app.use('/api/admin/governance', governanceRouter);

describe('Admin Governance Policy Workflow Routes', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(true);
  });

  it('POST /policies/:id/submit transitions policy to IN_REVIEW', async () => {
    vi.spyOn(PolicyWorkflowService, 'submitForReview').mockResolvedValue({
      id: 'p1',
      status: PolicyStatus.IN_REVIEW,
    } as any);

    const res = await request(app)
      .post('/api/admin/governance/policies/p1/submit')
      .send({ comments: 'Ready for review' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe(PolicyStatus.IN_REVIEW);
  });

  it('POST /policies/:id/approve transitions policy to APPROVED', async () => {
    vi.spyOn(PolicyWorkflowService, 'approvePolicy').mockResolvedValue({
      id: 'p1',
      status: PolicyStatus.APPROVED,
    } as any);

    const res = await request(app)
      .post('/api/admin/governance/policies/p1/approve')
      .send({ comments: 'Looks solid' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe(PolicyStatus.APPROVED);
  });

  it('POST /policies/:id/approve bubbles up 403 on separation of duties error', async () => {
    vi.spyOn(PolicyWorkflowService, 'approvePolicy').mockRejectedValue(
      new PolicyWorkflowError('Separation of duties: Author cannot approve their own policy', 403)
    );

    const res = await request(app)
      .post('/api/admin/governance/policies/p1/approve')
      .send({ comments: 'Approve self' });

    expect(res.status).toBe(403);
    expect(res.body.error).toContain('Separation of duties');
  });

  it('POST /policies/:id/activate activates approved policy', async () => {
    vi.spyOn(PolicyWorkflowService, 'activatePolicy').mockResolvedValue({
      id: 'p1',
      status: PolicyStatus.ACTIVE,
      isEnabled: true,
    } as any);

    const res = await request(app).post('/api/admin/governance/policies/p1/activate');

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe(PolicyStatus.ACTIVE);
    expect(res.body.data.isEnabled).toBe(true);
  });

  it('GET /policies/:id/history retrieves revisions and approvals', async () => {
    vi.spyOn(PolicyWorkflowService, 'getHistory').mockResolvedValue({
      id: 'p1',
      revisions: [{ version: 1, snapshot: {} }],
      approvals: [{ stage: 'SECURITY', status: 'APPROVED' }],
    } as any);

    const res = await request(app).get('/api/admin/governance/policies/p1/history');

    expect(res.status).toBe(200);
    expect(res.body.data.revisions).toHaveLength(1);
    expect(res.body.data.approvals).toHaveLength(1);
  });
});
