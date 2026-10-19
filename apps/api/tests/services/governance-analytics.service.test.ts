import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GovernanceAnalyticsService } from '../../src/services/governance/governance-analytics.service.js';
import { prisma } from '@repo/database';

describe('GovernanceAnalyticsService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('getCompliancePosture', () => {
    it('calculates compliance score using penalty weights and clamps to [0, 100]', async () => {
      vi.spyOn(prisma.governancePolicy, 'count').mockResolvedValueOnce(9).mockResolvedValueOnce(10);

      vi.spyOn(prisma.complianceViolation, 'findMany').mockResolvedValueOnce([
        { severity: 'CRITICAL' },
        { severity: 'HIGH' },
        { severity: 'MEDIUM' },
      ] as any);

      vi.spyOn(prisma.policyApproval, 'count').mockResolvedValue(1);
      vi.spyOn(prisma.auditEvent, 'findMany').mockResolvedValue([]);

      const posture = await GovernanceAnalyticsService.getCompliancePosture();

      // 100 - (1*10) - (1*5) - (1*2) - (1*3) = 80
      expect(posture.complianceScore).toBe(80);
      expect(posture.policyCoverage).toBe(90);
      expect(posture.openViolations).toBe(3);
      expect(posture.mttrHours).toBe(0);
      expect(posture.severityDistribution).toEqual({
        critical: 1,
        high: 1,
        medium: 1,
        low: 0,
      });
    });

    it('clamps score at 0 when penalties exceed 100', async () => {
      vi.spyOn(prisma.governancePolicy, 'count').mockResolvedValue(0);
      vi.spyOn(prisma.complianceViolation, 'findMany').mockResolvedValueOnce(
        Array(15).fill({ severity: 'CRITICAL' }) as any
      );
      vi.spyOn(prisma.policyApproval, 'count').mockResolvedValue(10);
      vi.spyOn(prisma.auditEvent, 'findMany').mockResolvedValue([]);

      const posture = await GovernanceAnalyticsService.getCompliancePosture();
      expect(posture.complianceScore).toBe(0);
    });

    it('buckets drift events across 30d, 60d, and 90d windows', async () => {
      const now = Date.now();
      vi.spyOn(prisma.governancePolicy, 'count').mockResolvedValue(1);
      vi.spyOn(prisma.complianceViolation, 'findMany').mockResolvedValue([]);
      vi.spyOn(prisma.policyApproval, 'count').mockResolvedValue(0);
      vi.spyOn(prisma.auditEvent, 'findMany').mockResolvedValue([
        { createdAt: new Date(now - 10 * 86400000) },
        { createdAt: new Date(now - 45 * 86400000) },
        { createdAt: new Date(now - 80 * 86400000) },
      ] as any);

      const posture = await GovernanceAnalyticsService.getCompliancePosture();
      expect(posture.driftFrequency30d).toBe(1);
      expect(posture.driftFrequency60d).toBe(2);
      expect(posture.driftFrequency90d).toBe(3);
    });
  });

  describe('getReviewAnalytics', () => {
    it('calculates on-time vs breached reviews and average duration', async () => {
      const start = new Date('2026-09-01T00:00:00Z');
      vi.spyOn(prisma.policyApproval, 'findMany').mockResolvedValue([
        {
          createdAt: start,
          updatedAt: new Date(start.getTime() + 8 * 3600 * 1000),
          reviewedAt: new Date(start.getTime() + 8 * 3600 * 1000),
          dueDate: new Date(start.getTime() + 24 * 3600 * 1000),
        },
        {
          createdAt: start,
          updatedAt: new Date(start.getTime() + 32 * 3600 * 1000),
          reviewedAt: new Date(start.getTime() + 32 * 3600 * 1000),
          dueDate: new Date(start.getTime() + 24 * 3600 * 1000),
        },
      ] as any);

      const stats = await GovernanceAnalyticsService.getReviewAnalytics(90);
      expect(stats.onTimeReviews).toBe(1);
      expect(stats.breachedReviews).toBe(1);
      expect(stats.slaCompliance).toBe(50);
      expect(stats.averageReviewHours).toBe(20);
    });
  });

  describe('getReviewerAnalytics', () => {
    it('aggregates reviewer metrics accurately', async () => {
      const start = new Date('2026-09-01T00:00:00Z');
      vi.spyOn(prisma.policyApproval, 'findMany').mockResolvedValue([
        {
          reviewerId: 'auditor@domain.com',
          status: 'APPROVED',
          createdAt: start,
          updatedAt: new Date(start.getTime() + 6 * 3600 * 1000),
          reviewedAt: new Date(start.getTime() + 6 * 3600 * 1000),
          dueDate: new Date(start.getTime() + 24 * 3600 * 1000),
        },
        {
          reviewerId: 'auditor@domain.com',
          status: 'PENDING',
          createdAt: start,
          updatedAt: start,
          reviewedAt: null,
          dueDate: new Date(start.getTime() + 24 * 3600 * 1000),
        },
      ] as any);

      const metrics = await GovernanceAnalyticsService.getReviewerAnalytics(90);
      expect(metrics).toHaveLength(1);
      expect(metrics[0].assigned).toBe(2);
      expect(metrics[0].completed).toBe(1);
      expect(metrics[0].averageCompletionHours).toBe(6);
    });
  });

  describe('getAuditReadiness', () => {
    it('returns combined audit readiness package status', async () => {
      vi.spyOn(prisma.governancePolicy, 'count').mockResolvedValue(15);
      vi.spyOn(prisma.policyApproval, 'count').mockResolvedValue(2);
      vi.spyOn(GovernanceAnalyticsService, 'getCompliancePosture').mockResolvedValue({
        complianceScore: 95,
        auditReadiness: 98,
        activePolicies: 15,
        policyCoverage: 100,
        openViolations: 0,
        mttrHours: 0,
        driftFrequency30d: 0,
        driftFrequency60d: 0,
        driftFrequency90d: 0,
        severityDistribution: { critical: 0, high: 0, medium: 0, low: 0 },
      });

      const readiness = await GovernanceAnalyticsService.getAuditReadiness();
      expect(readiness.auditReadiness).toBe(98);
      expect(readiness.evidenceExportAvailable).toBe(true);
      expect(readiness.policiesCurrent).toBe(15);
      expect(readiness.pendingApprovals).toBe(2);
    });
  });
});
