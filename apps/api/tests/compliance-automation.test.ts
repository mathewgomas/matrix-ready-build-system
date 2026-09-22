import { describe, it, expect, vi, beforeEach } from 'vitest';
import { complianceAutomationService } from '../src/services/governance/compliance-automation.service.js';
import { governanceRepository } from '@repo/database';
import { auditReportService } from '../src/services/governance/audit-report.service.js';

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('ComplianceAutomationService', () => {
  it('executes a sweep, audits frameworks, and records metrics', async () => {
    vi.spyOn(auditReportService, 'generateFrameworkReport').mockResolvedValue({
      framework: 'SOC2',
      generatedAt: new Date().toISOString(),
      overallScore: 95,
      policySummary: { total: 2, enabled: 2, disabled: 0 },
      violationSummary: { critical: 0, high: 0, medium: 0, low: 0, total: 0 },
      reviewQueue: { pendingFlagged: 0 },
      findings: ['Compliant'],
    });

    vi.spyOn(governanceRepository, 'pendingReviews').mockResolvedValue([
      {
        id: 'rev-old',
        promptPreview: 'Analyze payload',
        modelRequested: 'gpt-4',
        riskScore: 92,
        piiDetected: false,
        piiTypes: '',
        status: 'FLAGGED',
        reviewerEmail: null,
        reviewedAt: null,
        createdAt: new Date(Date.now() - 36 * 60 * 60 * 1000), // 36 hours ago (SLA breach)
      },
    ]);

    const recordViolationSpy = vi
      .spyOn(governanceRepository, 'createViolation')
      .mockResolvedValue({} as any);

    const recordMetricSpy = vi
      .spyOn(governanceRepository, 'recordMetric')
      .mockResolvedValue({} as any);

    vi.spyOn(governanceRepository, 'listPolicies').mockResolvedValue([
      { id: 'pol-compliance-1', category: 'COMPLIANCE' } as any,
    ]);
    vi.spyOn(governanceRepository, 'listViolations').mockResolvedValue([]);

    const result = await complianceAutomationService.runComplianceSweep();

    expect(result.frameworksAudited).toContain('SOC2');
    expect(result.staleReviewsFlagged).toBe(1);
    expect(recordViolationSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        violationType: 'SLA_BREACH_PENDING_REVIEW',
        severity: 'HIGH',
      })
    );
    expect(recordMetricSpy).toHaveBeenCalled();
  });

  it('does not create duplicate SLA breach violations', async () => {
    vi.spyOn(auditReportService, 'generateFrameworkReport').mockResolvedValue({
      framework: 'SOC2',
      generatedAt: new Date().toISOString(),
      overallScore: 95,
      policySummary: { total: 2, enabled: 2, disabled: 0 },
      violationSummary: { critical: 0, high: 0, medium: 0, low: 0, total: 0 },
      reviewQueue: { pendingFlagged: 0 },
      findings: ['Compliant'],
    });

    const createViolationSpy = vi
      .spyOn(governanceRepository, 'createViolation')
      .mockResolvedValue({} as any);

    vi.spyOn(governanceRepository, 'createAudit').mockResolvedValue({
      id: 'mock-audit-id',
      framework: 'SOC2',
      score: 95,
      findings: '{}',
      generatedAt: new Date(),
    } as any);

    vi.spyOn(governanceRepository, 'recordMetric').mockResolvedValue({} as any);

    vi.spyOn(governanceRepository, 'pendingReviews').mockResolvedValue([
      {
        id: 'rev-old',
        reviewerEmail: null,
        riskScore: 92,
        createdAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
      },
    ] as any);

    vi.spyOn(governanceRepository, 'listPolicies').mockResolvedValue([
      {
        id: 'policy-1',
        category: 'COMPLIANCE',
      },
    ] as any);

    vi.spyOn(governanceRepository, 'listViolations').mockResolvedValue([
      {
        violationType: 'SLA_BREACH_PENDING_REVIEW',
        detail:
          'Prompt review rev-old (risk: 92) has been pending human inspection for more than 24 hours.',
      },
    ] as any);

    const result = await complianceAutomationService.runComplianceSweep();

    expect(result.staleReviewsFlagged).toBe(0);
    expect(createViolationSpy).not.toHaveBeenCalled();
  });

  it('manages scheduler lifecycle and status', () => {
    complianceAutomationService.startScheduler(60000);
    expect(complianceAutomationService.getStatus().active).toBe(true);

    complianceAutomationService.stopScheduler();
    expect(complianceAutomationService.getStatus().active).toBe(false);
  });
});
