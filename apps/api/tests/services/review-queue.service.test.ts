import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ReviewQueueService } from '../../src/services/governance/review-queue.service.js';
import {
  ApprovalStage,
  ApprovalStatus,
} from '../../src/services/governance/policy-workflow.service.js';
import { prisma } from '@repo/database';

describe('ReviewQueueService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const basePolicy = {
    id: 'pol-1',
    name: 'Sanitization Filter',
    category: 'DATA_MASKING',
    severity: 'HIGH',
    version: 1,
  };

  it('computes SLA status accurately based on dates', () => {
    const now = new Date('2026-09-23T00:00:00Z');
    const future = new Date('2026-09-24T00:00:00Z');
    const past = new Date('2026-09-22T00:00:00Z');

    expect(ReviewQueueService.computeSlaStatus(future, null, now)).toBe('ON_TIME');
    expect(ReviewQueueService.computeSlaStatus(past, null, now)).toBe('BREACHED');
    expect(ReviewQueueService.computeSlaStatus(past, new Date('2026-09-22T12:00:00Z'), now)).toBe(
      'ESCALATED'
    );
  });

  it('filters queue by reviewer when calling getMyReviews', async () => {
    vi.spyOn(prisma.policyApproval, 'findMany').mockResolvedValue([
      {
        id: 'app-1',
        policyId: 'pol-1',
        version: 1,
        stage: ApprovalStage.SECURITY,
        status: ApprovalStatus.PENDING,
        assignedToId: 'usr-sec-officer',
        dueDate: new Date(Date.now() + 100000),
        escalatedAt: null,
        createdAt: new Date(),
        policy: basePolicy,
      },
    ] as any);

    const result = await ReviewQueueService.getMyReviews('usr-sec-officer');

    expect(prisma.policyApproval.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: ApprovalStatus.PENDING,
          assignedToId: 'usr-sec-officer',
        }),
      })
    );
    expect(result).toHaveLength(1);
    expect(result[0]?.assignedToId).toBe('usr-sec-officer');
    expect(result[0]?.slaStatus).toBe('ON_TIME');
  });

  it('aggregates workload metrics with SLA counts', async () => {
    const past = new Date(Date.now() - 3600 * 1000);
    const future = new Date(Date.now() + 3600 * 1000);

    vi.spyOn(prisma.policyApproval, 'findMany').mockResolvedValue([
      { stage: ApprovalStage.SECURITY, assignedToId: 'u1', dueDate: future, escalatedAt: null },
      { stage: ApprovalStage.COMPLIANCE, assignedToId: 'u2', dueDate: past, escalatedAt: null },
      { stage: ApprovalStage.LEGAL, assignedToId: 'u3', dueDate: past, escalatedAt: new Date() },
    ] as any);

    const metrics = await ReviewQueueService.getWorkloadMetrics();

    expect(metrics.totalPending).toBe(3);
    expect(metrics.onTimeCount).toBe(1);
    expect(metrics.breachedCount).toBe(1);
    expect(metrics.escalatedCount).toBe(1);
    expect(metrics.byStage[ApprovalStage.SECURITY]).toBe(1);
  });
});
