import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import { governanceRouter } from '../src/routes/governance.routes.js';

vi.mock('../src/middleware/authMiddleware.js', () => ({
  protect: (req: any, _res: any, next: any) => {
    req.user = {
      id: 'test-admin',
      userId: 'test-admin',
      email: 'admin@test.local',
      role: 'ADMIN',
    };
    next();
  },
}));

vi.mock('../src/services/governance/index.js', () => ({
  governanceService: {
    listPolicies: vi.fn().mockResolvedValue([{ id: 'pol-1', name: 'PII Protection' }]),
    getPolicy: vi
      .fn()
      .mockImplementation((id: string) =>
        id === 'pol-1'
          ? Promise.resolve({ id: 'pol-1', name: 'PII Protection' })
          : Promise.resolve(null)
      ),
    createPolicy: vi.fn().mockResolvedValue({ id: 'pol-2', name: 'New Policy' }),
    updatePolicy: vi.fn().mockResolvedValue({ id: 'pol-1', name: 'Updated' }),
    deletePolicy: vi.fn().mockResolvedValue({ id: 'pol-1' }),
  },
  violationService: {
    listViolations: vi.fn().mockResolvedValue([]),
    violationCounts: vi.fn().mockResolvedValue([{ severity: 'HIGH', _count: { id: 2 } }]),
    getViolation: vi.fn().mockResolvedValue({ id: 'viol-1' }),
    createViolation: vi.fn().mockResolvedValue({ id: 'viol-1' }),
    violationsByPolicy: vi.fn().mockResolvedValue([]),
    violationsBySeverity: vi.fn().mockResolvedValue([]),
    violationsByActor: vi.fn().mockResolvedValue([]),
  },
  reviewService: {
    listReviews: vi.fn().mockResolvedValue([]),
    pendingReviews: vi.fn().mockResolvedValue([]),
    reviewCounts: vi.fn().mockResolvedValue([]),
    getReview: vi.fn().mockResolvedValue({ id: 'rev-1' }),
    createReview: vi.fn().mockResolvedValue({ id: 'rev-1' }),
    approveReview: vi.fn().mockResolvedValue({ id: 'rev-1', status: 'APPROVED' }),
    rejectReview: vi.fn().mockResolvedValue({ id: 'rev-1', status: 'REJECTED' }),
  },
  auditService: {
    listAudits: vi.fn().mockResolvedValue([]),
    latestAudit: vi.fn().mockResolvedValue({ id: 'aud-1', framework: 'SOC2' }),
    createAudit: vi.fn().mockResolvedValue({ id: 'aud-1' }),
  },
  metricService: {
    getMetricHistory: vi.fn().mockResolvedValue([{ key: 'score', value: 98 }]),
    latestMetric: vi.fn().mockResolvedValue({ key: 'score', value: 98 }),
    recordMetric: vi.fn().mockResolvedValue({ id: 'm-1' }),
  },
  auditReportService: {
    generateFrameworkReport: vi.fn(),
    exportToFormat: vi.fn(),
  },
  complianceAutomationService: {
    getStatus: vi.fn(),
    runComplianceSweep: vi.fn(),
  },
}));

const app = express();
app.use(express.json());

app.use((req, _res, next) => {
  req.user = {
    id: 'test-admin',
    userId: 'test-admin',
    email: 'admin@test.local',
    role: 'ADMIN',
  };
  next();
});

app.use('/api/governance', governanceRouter);

describe('Governance API Routes', () => {
  it('GET /api/governance/policies returns list of policies', async () => {
    const res = await request(app).get('/api/governance/policies');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: 'pol-1', name: 'PII Protection' }]);
  });

  it('GET /api/governance/reviews/pending returns pending reviews', async () => {
    const res = await request(app).get('/api/governance/reviews/pending');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('POST /api/governance/reviews/:id/approve approves review', async () => {
    const res = await request(app)
      .post('/api/governance/reviews/rev-1/approve')
      .send({ reviewerEmail: 'auditor@company.com' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('APPROVED');
  });

  it('GET /api/governance/violations/counts returns counts', async () => {
    const res = await request(app).get('/api/governance/violations/counts');
    expect(res.status).toBe(200);
  });
});
