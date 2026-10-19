import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ReviewEscalationService } from '../../src/services/governance/review-escalation.service.js';
import { prisma } from '@repo/database';
import {
  ApprovalStage,
  ApprovalStatus,
} from '../../src/services/governance/policy-workflow.service.js';

describe('ReviewEscalationService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('scans overdue reviews and marks unescalated ones as escalated', async () => {
    const overduePastDate = new Date(Date.now() - 3600 * 1000);
    const mockOverdueApprovals = [
      {
        id: 'app-overdue-1',
        policyId: 'pol-1',
        stage: ApprovalStage.SECURITY,
        status: ApprovalStatus.PENDING,
        dueDate: overduePastDate,
        escalatedAt: null,
        assignedToId: 'usr-1',
        policy: { id: 'pol-1', name: 'Model Safety Policy', severity: 'HIGH', version: 1 },
      },
      {
        id: 'app-already-escalated',
        policyId: 'pol-2',
        stage: ApprovalStage.COMPLIANCE,
        status: ApprovalStatus.PENDING,
        dueDate: overduePastDate,
        escalatedAt: new Date(Date.now() - 1000),
        assignedToId: 'usr-2',
        policy: { id: 'pol-2', name: 'PII Scrubbing Policy', severity: 'CRITICAL', version: 1 },
      },
    ];

    vi.spyOn(prisma.policyApproval, 'findMany').mockResolvedValue(mockOverdueApprovals as any);

    const updateMock = vi.fn().mockResolvedValue({});
    const auditCreateMock = vi.fn().mockResolvedValue({});

    vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => {
      return cb({
        policyApproval: { update: updateMock },
        auditEvent: { create: auditCreateMock },
      });
    });

    const result = await ReviewEscalationService.processEscalations({
      fallbackReviewerId: 'usr-lead-admin',
    });

    expect(result.breachedCount).toBe(2);
    expect(result.escalatedCount).toBe(1);
    expect(result.escalatedIds).toEqual(['app-overdue-1']);

    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'app-overdue-1' },
        data: expect.objectContaining({
          assignedToId: 'usr-lead-admin',
          escalatedAt: expect.any(Date),
        }),
      })
    );

    expect(auditCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'REVIEW_ESCALATED',
          resource: 'policy-approval:app-overdue-1',
        }),
      })
    );
  });

  it('manually force escalates an approval stage with custom reason', async () => {
    const mockApproval = {
      id: 'app-manual',
      policyId: 'pol-3',
      stage: ApprovalStage.LEGAL,
      status: ApprovalStatus.PENDING,
    };

    const updateMock = vi.fn().mockResolvedValue({ ...mockApproval, escalatedAt: new Date() });
    const auditCreateMock = vi.fn().mockResolvedValue({});

    vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => {
      return cb({
        policyApproval: {
          findUnique: vi.fn().mockResolvedValue(mockApproval),
          update: updateMock,
        },
        auditEvent: { create: auditCreateMock },
      });
    });

    const res = await ReviewEscalationService.forceEscalate(
      'app-manual',
      'lead-counsel@system.local',
      'Audit deadline approaching'
    );

    expect(res.escalatedAt).toBeDefined();
    expect(auditCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'REVIEW_ESCALATED',
          actorEmail: 'lead-counsel@system.local',
          metadata: expect.stringContaining('Audit deadline approaching'),
        }),
      })
    );
  });
});
