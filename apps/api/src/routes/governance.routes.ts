import { Router, Request, Response } from 'express';
import {
  governanceService,
  violationService,
  reviewService,
  auditService,
  metricService,
  auditReportService,
  complianceAutomationService,
  type ComplianceFramework,
} from '../services/governance/index.js';

export const governanceRouter = Router();

// ============================================================================
// POLICIES
// ============================================================================

// GET /api/governance/policies
governanceRouter.get('/policies', async (_req: Request, res: Response) => {
  try {
    const policies = await governanceService.listPolicies();
    res.json(policies);
  } catch {
    res.status(500).json({ error: 'Failed to list governance policies' });
  }
});

// GET /api/governance/policies/:id
governanceRouter.get('/policies/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const policy = await governanceService.getPolicy(id);
    if (!policy) {
      res.status(404).json({ error: 'Policy not found' });
      return;
    }
    res.json(policy);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve policy' });
  }
});

// POST /api/governance/policies
governanceRouter.post('/policies', async (req: Request, res: Response) => {
  try {
    const policy = await governanceService.createPolicy(req.body);
    res.status(201).json(policy);
  } catch {
    res.status(500).json({ error: 'Failed to create policy' });
  }
});

// PUT /api/governance/policies/:id
governanceRouter.put('/policies/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const policy = await governanceService.updatePolicy(id, req.body);
    res.json(policy);
  } catch {
    res.status(500).json({ error: 'Failed to update policy' });
  }
});

// DELETE /api/governance/policies/:id
governanceRouter.delete('/policies/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await governanceService.deletePolicy(id);
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Failed to delete policy' });
  }
});

// ============================================================================
// VIOLATIONS
// ============================================================================

// GET /api/governance/violations
governanceRouter.get('/violations', async (req: Request, res: Response) => {
  try {
    const { policyId, severity, actorEmail } = req.query;

    if (typeof policyId === 'string') {
      const violations = await violationService.violationsByPolicy(policyId);
      res.json(violations);
      return;
    }

    if (typeof severity === 'string') {
      const violations = await violationService.violationsBySeverity(severity);
      res.json(violations);
      return;
    }

    if (typeof actorEmail === 'string') {
      const violations = await violationService.violationsByActor(actorEmail);
      res.json(violations);
      return;
    }

    const violations = await violationService.listViolations();
    res.json(violations);
  } catch {
    res.status(500).json({ error: 'Failed to list violations' });
  }
});

// GET /api/governance/violations/counts
governanceRouter.get('/violations/counts', async (_req: Request, res: Response) => {
  try {
    const counts = await violationService.violationCounts();
    res.json(counts);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve violation counts' });
  }
});

// GET /api/governance/violations/:id
governanceRouter.get('/violations/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const violation = await violationService.getViolation(id);
    if (!violation) {
      res.status(404).json({ error: 'Violation not found' });
      return;
    }
    res.json(violation);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve violation' });
  }
});

// POST /api/governance/violations
governanceRouter.post('/violations', async (req: Request, res: Response) => {
  try {
    const violation = await violationService.createViolation(req.body);
    res.status(201).json(violation);
  } catch {
    res.status(500).json({ error: 'Failed to record violation' });
  }
});

// ============================================================================
// REVIEWS
// ============================================================================

// GET /api/governance/reviews
governanceRouter.get('/reviews', async (_req: Request, res: Response) => {
  try {
    const reviews = await reviewService.listReviews();
    res.json(reviews);
  } catch {
    res.status(500).json({ error: 'Failed to list reviews' });
  }
});

// GET /api/governance/reviews/pending
governanceRouter.get('/reviews/pending', async (_req: Request, res: Response) => {
  try {
    const pending = await reviewService.pendingReviews();
    res.json(pending);
  } catch {
    res.status(500).json({ error: 'Failed to list pending reviews' });
  }
});

// GET /api/governance/reviews/counts
governanceRouter.get('/reviews/counts', async (_req: Request, res: Response) => {
  try {
    const counts = await reviewService.reviewCounts();
    res.json(counts);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve review counts' });
  }
});

// GET /api/governance/reviews/:id
governanceRouter.get('/reviews/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const review = await reviewService.getReview(id);
    if (!review) {
      res.status(404).json({ error: 'Review not found' });
      return;
    }
    res.json(review);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve review' });
  }
});

// POST /api/governance/reviews
governanceRouter.post('/reviews', async (req: Request, res: Response) => {
  try {
    const review = await reviewService.createReview(req.body);
    res.status(201).json(review);
  } catch {
    res.status(500).json({ error: 'Failed to create review' });
  }
});

// POST /api/governance/reviews/:id/approve
governanceRouter.post('/reviews/:id/approve', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const reviewerEmail = req.body.reviewerEmail ?? 'admin@system.local';
    const approved = await reviewService.approveReview(id, reviewerEmail);
    res.json(approved);
  } catch {
    res.status(500).json({ error: 'Failed to approve review' });
  }
});

// POST /api/governance/reviews/:id/reject
governanceRouter.post('/reviews/:id/reject', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const reviewerEmail = req.body.reviewerEmail ?? 'admin@system.local';
    const rejected = await reviewService.rejectReview(id, reviewerEmail);
    res.json(rejected);
  } catch {
    res.status(500).json({ error: 'Failed to reject review' });
  }
});

// ============================================================================
// AUDITS
// ============================================================================

// GET /api/governance/audits
governanceRouter.get('/audits', async (req: Request, res: Response) => {
  try {
    const { framework } = req.query;
    if (typeof framework === 'string') {
      const latest = await auditService.latestAudit(framework);
      res.json(latest ? [latest] : []);
      return;
    }
    const audits = await auditService.listAudits();
    res.json(audits);
  } catch {
    res.status(500).json({ error: 'Failed to list audits' });
  }
});

// POST /api/governance/audits
governanceRouter.post('/audits', async (req: Request, res: Response) => {
  try {
    const audit = await auditService.createAudit(req.body);
    res.status(201).json(audit);
  } catch {
    res.status(500).json({ error: 'Failed to create audit' });
  }
});

// POST /api/governance/audits/generate
governanceRouter.post('/audits/generate', async (req: Request, res: Response) => {
  try {
    const framework = (req.body?.framework || 'SOC2') as ComplianceFramework;
    const report = await auditReportService.generateFrameworkReport(framework);
    res.status(201).json(report);
  } catch {
    res.status(500).json({ error: 'Failed to generate audit report' });
  }
});

// GET /api/governance/audits/:id/export
governanceRouter.get('/audits/:id/export', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const format = (req.query.format as 'json' | 'csv' | 'markdown') || 'json';
    const audit = await auditService.getAudit(id);

    if (!audit) {
      res.status(404).json({ error: 'Audit record not found' });
      return;
    }

    let reportData;
    try {
      reportData = JSON.parse(audit.findings);
    } catch {
      reportData = {
        framework: audit.framework as ComplianceFramework,
        generatedAt: audit.generatedAt.toISOString(),
        overallScore: audit.score,
        policySummary: { total: 0, enabled: 0, disabled: 0 },
        violationSummary: { critical: 0, high: 0, medium: 0, low: 0, total: 0 },
        reviewQueue: { pendingFlagged: 0 },
        findings: [audit.findings],
      };
    }

    const { content, contentType } = auditReportService.exportToFormat(reportData, format);
    res.setHeader('Content-Type', contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="audit-${audit.framework.toLowerCase()}-${id}.${format === 'markdown' ? 'md' : format}"`
    );
    res.send(content);
  } catch {
    res.status(500).json({ error: 'Failed to export audit report' });
  }
});

// ============================================================================
// AUDIT EVENTS
// ============================================================================

// GET /api/governance/audit-events
governanceRouter.get('/audit-events', async (req: Request, res: Response) => {
  try {
    const { actor, action, orgId, page, limit } = req.query;
    const result = await auditService.listAuditEvents({
      actor: typeof actor === 'string' ? actor : undefined,
      action: typeof action === 'string' ? action : undefined,
      orgId: typeof orgId === 'string' ? orgId : undefined,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 25,
    });
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Failed to fetch audit events' });
  }
});

// GET /api/governance/audit-events/:id
governanceRouter.get('/audit-events/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const event = await auditService.getAuditEvent(id);
    if (!event) {
      res.status(404).json({ error: 'Audit event not found' });
      return;
    }
    res.json(event);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve audit event' });
  }
});

// ============================================================================
// METRICS
// ============================================================================

// GET /api/governance/metrics/:key
governanceRouter.get('/metrics/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const history = await metricService.getMetricHistory(key);
    res.json(history);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve metric history' });
  }
});

// GET /api/governance/metrics/:key/latest
governanceRouter.get('/metrics/:key/latest', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const latest = await metricService.latestMetric(key);
    if (!latest) {
      res.status(404).json({ error: 'Metric not found' });
      return;
    }
    res.json(latest);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve latest metric' });
  }
});

// POST /api/governance/metrics
governanceRouter.post('/metrics', async (req: Request, res: Response) => {
  try {
    const metric = await metricService.recordMetric(req.body);
    res.status(201).json(metric);
  } catch {
    res.status(500).json({ error: 'Failed to record metric' });
  }
});

// ============================================================================
// AUTOMATION & CRON
// ============================================================================

// GET /api/governance/automation/status
governanceRouter.get('/automation/status', (_req: Request, res: Response) => {
  try {
    const status = complianceAutomationService.getStatus();
    res.json(status);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve automation status' });
  }
});

// POST /api/governance/automation/run
governanceRouter.post('/automation/run', async (_req: Request, res: Response) => {
  try {
    const result = await complianceAutomationService.runComplianceSweep();
    res.status(200).json({ success: true, result });
  } catch {
    res.status(500).json({ error: 'Failed to execute compliance automation sweep' });
  }
});
