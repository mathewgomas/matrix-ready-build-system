import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  PolicyWorkflowService,
  PolicyWorkflowError,
  PolicyStatus,
  ApprovalStage,
  ApprovalStatus,
} from '../../src/services/governance/policy-workflow.service.js';
import { prisma } from '@repo/database';

describe('PolicyWorkflowService (Multi-Stage Pipeline)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const mockContext = {
    actorId: 'usr-reviewer',
    actorEmail: 'reviewer@system.local',
    comments: 'Reviewed and compliant',
  };

  it('submits a DRAFT policy, creating the SECURITY stage', async () => {
    const draftPolicy = { id: 'pol-1', status: PolicyStatus.DRAFT, version: 1 };
    const approvalCreate = vi.fn().mockResolvedValue({});
    const auditCreate = vi.fn().mockResolvedValue({});
    const policyUpdate = vi
      .fn()
      .mockResolvedValue({ ...draftPolicy, status: PolicyStatus.IN_REVIEW });

    vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => {
      return cb({
        governancePolicy: {
          findUnique: vi.fn().mockResolvedValue(draftPolicy),
          update: policyUpdate,
        },
        policyApproval: { create: approvalCreate },
        auditEvent: { create: auditCreate },
      });
    });

    const result = await PolicyWorkflowService.submitForReview('pol-1', mockContext);

    expect(result.status).toBe(PolicyStatus.IN_REVIEW);
    expect(approvalCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          stage: ApprovalStage.SECURITY,
          status: ApprovalStatus.PENDING,
        }),
      })
    );
  });

  it('advances from SECURITY to COMPLIANCE when approved', async () => {
    const inReviewPolicy = {
      id: 'pol-1',
      status: PolicyStatus.IN_REVIEW,
      version: 1,
      approvals: [{ id: 'app-1', stage: ApprovalStage.SECURITY, status: ApprovalStatus.PENDING }],
    };

    const approvalUpdate = vi.fn().mockResolvedValue({});
    const approvalCreate = vi.fn().mockResolvedValue({});

    vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => {
      return cb({
        governancePolicy: { findUnique: vi.fn().mockResolvedValue(inReviewPolicy) },
        policyApproval: {
          update: approvalUpdate,
          create: approvalCreate,
        },
        auditEvent: { create: vi.fn().mockResolvedValue({}) },
      });
    });

    const result = await PolicyWorkflowService.approveCurrentStage('pol-1', mockContext);

    expect(result.completedStage).toBe(ApprovalStage.SECURITY);
    expect(result.allStagesComplete).toBe(false);
    expect(approvalCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          stage: ApprovalStage.COMPLIANCE,
          status: ApprovalStatus.PENDING,
        }),
      })
    );
  });

  it('promotes policy to APPROVED when final stage (LEGAL) is approved', async () => {
    const inReviewPolicy = {
      id: 'pol-1',
      status: PolicyStatus.IN_REVIEW,
      version: 1,
      approvals: [{ id: 'app-3', stage: ApprovalStage.LEGAL, status: ApprovalStatus.PENDING }],
    };

    const approvalUpdate = vi.fn().mockResolvedValue({});
    const policyUpdate = vi
      .fn()
      .mockResolvedValue({ ...inReviewPolicy, status: PolicyStatus.APPROVED });

    vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => {
      return cb({
        governancePolicy: {
          findUnique: vi.fn().mockResolvedValue(inReviewPolicy),
          update: policyUpdate,
        },
        policyApproval: { update: approvalUpdate },
        auditEvent: { create: vi.fn().mockResolvedValue({}) },
      });
    });

    const result = await PolicyWorkflowService.approveCurrentStage('pol-1', mockContext);

    expect(result.completedStage).toBe(ApprovalStage.LEGAL);
    expect(result.allStagesComplete).toBe(true);
    expect(result.policyStatus).toBe(PolicyStatus.APPROVED);
    expect(policyUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: PolicyStatus.APPROVED }),
      })
    );
  });

  it('computes SLA status accurately in review queue', async () => {
    const pastDate = new Date(Date.now() - 3600 * 1000);
    const futureDate = new Date(Date.now() + 3600 * 1000);

    vi.spyOn(prisma.policyApproval, 'findMany').mockResolvedValue([
      {
        id: 'app-on-time',
        stage: ApprovalStage.SECURITY,
        dueDate: futureDate,
        escalatedAt: null,
      },
      {
        id: 'app-breached',
        stage: ApprovalStage.COMPLIANCE,
        dueDate: pastDate,
        escalatedAt: null,
      },
      {
        id: 'app-escalated',
        stage: ApprovalStage.LEGAL,
        dueDate: pastDate,
        escalatedAt: new Date(),
      },
    ] as any);

    const queue = await PolicyWorkflowService.getPendingReviewQueue();

    expect(queue.find((q) => q.id === 'app-on-time')?.slaStatus).toBe('ON_TIME');
    expect(queue.find((q) => q.id === 'app-breached')?.slaStatus).toBe('BREACHED');
    expect(queue.find((q) => q.id === 'app-escalated')?.slaStatus).toBe('ESCALATED');
  });
});
