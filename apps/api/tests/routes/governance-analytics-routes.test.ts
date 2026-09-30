import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { governanceRouter } from '../../src/routes/admin/governance.routes.js';
import { RBACService } from '../../src/services/rbac.service.js';
import { GovernanceAnalyticsService } from '../../src/services/governance/governance-analytics.service.js';

const app = express();
app.use(express.json());
app.use((req, _res, next) => {
  (req as any).user = { id: 'usr-auditor', email: 'auditor@compliance.org', role: 'AUDITOR' };
  next();
});
app.use('/api/admin/governance', governanceRouter);

describe('Governance Analytics Routes', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(true);
  });

  it('GET /api/admin/governance/analytics/posture returns 200 with posture data', async () => {
    vi.spyOn(GovernanceAnalyticsService, 'getCompliancePosture').mockResolvedValue({
      complianceScore: 92,
      auditReadiness: 96,
      activePolicies: 17,
      policyCoverage: 89,
      openViolations: 4,
      mttrHours: 18.4,
      driftFrequency30d: 4,
      driftFrequency60d: 11,
      driftFrequency90d: 19,
      severityDistribution: { critical: 0, high: 2, medium: 2, low: 0 },
    });

    const res = await request(app).get('/api/admin/governance/analytics/posture').expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.complianceScore).toBe(92);
  });

  it('GET /api/admin/governance/analytics/reviews returns 200 with SLA window analytics', async () => {
    vi.spyOn(GovernanceAnalyticsService, 'getReviewAnalytics').mockResolvedValue({
      window: '90d',
      onTimeReviews: 137,
      breachedReviews: 11,
      slaCompliance: 92.6,
      averageReviewHours: 22.4,
    });

    const res = await request(app)
      .get('/api/admin/governance/analytics/reviews?window=90')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.slaCompliance).toBe(92.6);
  });

  it('GET /api/admin/governance/analytics/reviewers returns 200 with per-reviewer list', async () => {
    vi.spyOn(GovernanceAnalyticsService, 'getReviewerAnalytics').mockResolvedValue([
      {
        reviewer: 'alice@example.com',
        assigned: 24,
        completed: 21,
        breached: 1,
        averageCompletionHours: 15.6,
      },
    ]);

    const res = await request(app).get('/api/admin/governance/analytics/reviewers').expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].reviewer).toBe('alice@example.com');
  });

  it('GET /api/admin/governance/analytics/readiness returns 200 with audit readiness markers', async () => {
    vi.spyOn(GovernanceAnalyticsService, 'getAuditReadiness').mockResolvedValue({
      auditReadiness: 96,
      evidenceExportAvailable: true,
      policiesCurrent: 17,
      pendingApprovals: 2,
    });

    const res = await request(app).get('/api/admin/governance/analytics/readiness').expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.auditReadiness).toBe(96);
  });
});
