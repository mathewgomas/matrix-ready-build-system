import { prisma } from '@repo/database';

export const PolicyStatus = {
  DRAFT: 'DRAFT',
  IN_REVIEW: 'IN_REVIEW',
  APPROVED: 'APPROVED',
  ACTIVE: 'ACTIVE',
  REJECTED: 'REJECTED',
  ARCHIVED: 'ARCHIVED',
} as const;
export type PolicyStatus = (typeof PolicyStatus)[keyof typeof PolicyStatus];

export const ApprovalStage = {
  SECURITY: 'SECURITY',
  COMPLIANCE: 'COMPLIANCE',
  LEGAL: 'LEGAL',
} as const;
export type ApprovalStage = (typeof ApprovalStage)[keyof typeof ApprovalStage];

export const ApprovalStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
} as const;
export type ApprovalStatus = (typeof ApprovalStatus)[keyof typeof ApprovalStatus];

export const STAGE_PIPELINE: readonly ApprovalStage[] = [
  ApprovalStage.SECURITY,
  ApprovalStage.COMPLIANCE,
  ApprovalStage.LEGAL,
];

export class PolicyWorkflowError extends Error {
  constructor(
    message: string,
    public statusCode: number = 400
  ) {
    super(message);
    this.name = 'PolicyWorkflowError';
  }
}

export interface TransitionContext {
  actorId: string;
  actorEmail: string;
  comments?: string;
  ipAddress?: string;
  orgId?: string;
  assigneeId?: string;
  dueDate?: Date;
}

export class PolicyWorkflowService {
  private static readonly ALLOWED_TRANSITIONS: Record<PolicyStatus, readonly PolicyStatus[]> = {
    DRAFT: [PolicyStatus.IN_REVIEW, PolicyStatus.ARCHIVED],
    IN_REVIEW: [PolicyStatus.APPROVED, PolicyStatus.REJECTED, PolicyStatus.DRAFT],
    APPROVED: [PolicyStatus.ACTIVE, PolicyStatus.DRAFT],
    ACTIVE: [PolicyStatus.ARCHIVED, PolicyStatus.IN_REVIEW],
    REJECTED: [PolicyStatus.DRAFT, PolicyStatus.ARCHIVED],
    ARCHIVED: [],
  };

  /**
   * Submits a DRAFT policy for review, initializing the first stage (SECURITY).
   */
  static async submitForReview(policyId: string, context: TransitionContext) {
    return prisma.$transaction(async (tx) => {
      const policy = await tx.governancePolicy.findUnique({
        where: { id: policyId },
      });

      if (!policy) throw new PolicyWorkflowError('Policy not found', 404);
      this.validateTransition(policy.status as PolicyStatus, PolicyStatus.IN_REVIEW);

      const defaultDueDate = context.dueDate || new Date(Date.now() + 72 * 3600 * 1000);

      // Create initial SECURITY stage
      await tx.policyApproval.create({
        data: {
          policyId: policy.id,
          version: policy.version,
          stage: ApprovalStage.SECURITY,
          status: ApprovalStatus.PENDING,
          assignedToId: context.assigneeId || null,
          dueDate: defaultDueDate,
          comments: context.comments || 'Submitted for multi-stage governance review',
        },
      });

      const updated = await tx.governancePolicy.update({
        where: { id: policyId },
        data: {
          status: PolicyStatus.IN_REVIEW,
          updatedBy: context.actorId,
        },
      });

      await tx.auditEvent.create({
        data: {
          action: 'POLICY_SUBMITTED',
          actorEmail: context.actorEmail,
          resource: `policy:${policy.id}`,
          ipAddress: context.ipAddress || '127.0.0.1',
          orgId: context.orgId || 'default',
          metadata: JSON.stringify({
            policyId: policy.id,
            stage: ApprovalStage.SECURITY,
            assignedToId: context.assigneeId,
            dueDate: defaultDueDate,
          }),
        },
      });

      return updated;
    });
  }

  /**
   * Approves the current active stage in the pipeline.
   * If further stages remain, creates the next pending stage.
   * If this was LEGAL (last stage), transitions the policy to APPROVED.
   */
  static async approveCurrentStage(policyId: string, context: TransitionContext) {
    return prisma.$transaction(async (tx) => {
      const policy = await tx.governancePolicy.findUnique({
        where: { id: policyId },
        include: {
          approvals: {
            where: { status: ApprovalStatus.PENDING },
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      });

      if (!policy) throw new PolicyWorkflowError('Policy not found', 404);
      if (policy.status !== PolicyStatus.IN_REVIEW) {
        throw new PolicyWorkflowError(`Cannot approve policy with status ${policy.status}`, 400);
      }

      if (policy.createdBy && policy.createdBy === context.actorId) {
        throw new PolicyWorkflowError(
          'Separation of duties: Author cannot approve their own policy',
          403
        );
      }

      const activeApproval = policy.approvals[0];
      if (!activeApproval) {
        throw new PolicyWorkflowError('No pending review stage found for this policy', 404);
      }

      // Mark current stage APPROVED
      await tx.policyApproval.update({
        where: { id: activeApproval.id },
        data: {
          status: ApprovalStatus.APPROVED,
          reviewerId: context.actorId,
          reviewedAt: new Date(),
          comments: context.comments,
        },
      });

      // Check current stage in pipeline
      const currentStageIdx = STAGE_PIPELINE.indexOf(activeApproval.stage as ApprovalStage);
      const isLastStage = currentStageIdx === STAGE_PIPELINE.length - 1;

      let nextStatus = policy.status as PolicyStatus;

      if (!isLastStage && currentStageIdx !== -1) {
        const nextStage = STAGE_PIPELINE[currentStageIdx + 1]!;
        const defaultDueDate = new Date(Date.now() + 72 * 3600 * 1000);

        // Advance to next stage
        await tx.policyApproval.create({
          data: {
            policyId: policy.id,
            version: policy.version,
            stage: nextStage,
            status: ApprovalStatus.PENDING,
            dueDate: defaultDueDate,
            comments: `Advanced to ${nextStage} review`,
          },
        });

        await tx.auditEvent.create({
          data: {
            action: 'POLICY_STAGE_ADVANCED',
            actorEmail: context.actorEmail,
            resource: `policy:${policy.id}`,
            ipAddress: context.ipAddress || '127.0.0.1',
            orgId: context.orgId || 'default',
            metadata: JSON.stringify({
              policyId: policy.id,
              completedStage: activeApproval.stage,
              nextStage,
            }),
          },
        });
      } else {
        // All stages approved -> promote policy to APPROVED
        nextStatus = PolicyStatus.APPROVED;
        await tx.governancePolicy.update({
          where: { id: policy.id },
          data: {
            status: PolicyStatus.APPROVED,
            updatedBy: context.actorId,
          },
        });

        await tx.auditEvent.create({
          data: {
            action: 'POLICY_APPROVED',
            actorEmail: context.actorEmail,
            resource: `policy:${policy.id}`,
            ipAddress: context.ipAddress || '127.0.0.1',
            orgId: context.orgId || 'default',
            metadata: JSON.stringify({
              policyId: policy.id,
              finalStage: activeApproval.stage,
            }),
          },
        });
      }

      return {
        policyId: policy.id,
        completedStage: activeApproval.stage,
        policyStatus: nextStatus,
        allStagesComplete: isLastStage,
      };
    });
  }

  /**
   * Rejects the policy at any active review stage, moving it to REJECTED.
   */
  static async rejectCurrentStage(policyId: string, context: TransitionContext) {
    if (!context.comments) {
      throw new PolicyWorkflowError('Comments are required when rejecting a policy', 400);
    }

    return prisma.$transaction(async (tx) => {
      const policy = await tx.governancePolicy.findUnique({
        where: { id: policyId },
        include: {
          approvals: {
            where: { status: ApprovalStatus.PENDING },
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      });

      if (!policy) throw new PolicyWorkflowError('Policy not found', 404);
      if (policy.status !== PolicyStatus.IN_REVIEW) {
        throw new PolicyWorkflowError(`Cannot reject policy with status ${policy.status}`, 400);
      }

      const activeApproval = policy.approvals[0];
      if (activeApproval) {
        await tx.policyApproval.update({
          where: { id: activeApproval.id },
          data: {
            status: ApprovalStatus.REJECTED,
            reviewerId: context.actorId,
            reviewedAt: new Date(),
            comments: context.comments,
          },
        });
      }

      const updated = await tx.governancePolicy.update({
        where: { id: policy.id },
        data: {
          status: PolicyStatus.REJECTED,
          updatedBy: context.actorId,
        },
      });

      await tx.auditEvent.create({
        data: {
          action: 'POLICY_REJECTED',
          actorEmail: context.actorEmail,
          resource: `policy:${policy.id}`,
          ipAddress: context.ipAddress || '127.0.0.1',
          orgId: context.orgId || 'default',
          metadata: JSON.stringify({
            policyId: policy.id,
            rejectedAtStage: activeApproval?.stage,
            comments: context.comments,
          }),
        },
      });

      return updated;
    });
  }

  /**
   * Activates an APPROVED policy, increments version, and creates an immutable snapshot.
   */
  static async activatePolicy(policyId: string, context: TransitionContext) {
    return prisma.$transaction(async (tx) => {
      const policy = await tx.governancePolicy.findUnique({
        where: { id: policyId },
      });

      if (!policy) throw new PolicyWorkflowError('Policy not found', 404);
      this.validateTransition(policy.status as PolicyStatus, PolicyStatus.ACTIVE);

      const snapshotData = {
        id: policy.id,
        name: policy.name,
        category: policy.category,
        description: policy.description,
        severity: policy.severity,
        action: policy.action,
        version: policy.version,
        activatedAt: new Date().toISOString(),
      };

      await tx.policyRevision.upsert({
        where: {
          policyId_version: {
            policyId: policy.id,
            version: policy.version,
          },
        },
        create: {
          policyId: policy.id,
          version: policy.version,
          snapshot: snapshotData,
          createdBy: context.actorId,
        },
        update: {
          snapshot: snapshotData,
        },
      });

      const updatedPolicy = await tx.governancePolicy.update({
        where: { id: policyId },
        data: {
          status: PolicyStatus.ACTIVE,
          isEnabled: true,
          updatedBy: context.actorId,
        },
      });

      await tx.auditEvent.create({
        data: {
          action: 'POLICY_ACTIVATED',
          actorEmail: context.actorEmail,
          resource: `policy:${policy.id}`,
          ipAddress: context.ipAddress || '127.0.0.1',
          orgId: context.orgId || 'default',
          metadata: JSON.stringify({
            policyId: policy.id,
            version: policy.version,
          }),
        },
      });

      return updatedPolicy;
    });
  }

  /**
   * Retrieves pending review queue items with derived SLA status.
   */

  static async getPendingReviewQueue(assignedToId?: string) {
    const whereClause: NonNullable<Parameters<typeof prisma.policyApproval.findMany>[0]>['where'] =
      {
        status: ApprovalStatus.PENDING,
        ...(assignedToId ? { assignedToId } : {}),
      };

    const pendingApprovals = await prisma.policyApproval.findMany({
      where: whereClause,
      include: {
        policy: {
          select: { id: true, name: true, category: true, severity: true, version: true },
        },
      },
      orderBy: { dueDate: 'asc' },
    });

    const now = new Date();

    return pendingApprovals.map((approval) => {
      let slaStatus: 'ON_TIME' | 'BREACHED' | 'ESCALATED' = 'ON_TIME';
      if (approval.escalatedAt) {
        slaStatus = 'ESCALATED';
      } else if (approval.dueDate && now > approval.dueDate) {
        slaStatus = 'BREACHED';
      }

      return {
        ...approval,
        slaStatus,
      };
    });
  }

  /**
   * Backward-compatible alias for existing tests/routes
   */
  static async approvePolicy(policyId: string, context: TransitionContext) {
    return this.approveCurrentStage(policyId, context);
  }

  /**
   * Backward-compatible alias for existing tests/routes
   */
  static async rejectPolicy(policyId: string, context: TransitionContext) {
    return this.rejectCurrentStage(policyId, context);
  }

  static async archivePolicy(policyId: string, context: TransitionContext) {
    return prisma.$transaction(async (tx) => {
      const policy = await tx.governancePolicy.findUnique({ where: { id: policyId } });
      if (!policy) throw new PolicyWorkflowError('Policy not found', 404);
      this.validateTransition(policy.status as PolicyStatus, PolicyStatus.ARCHIVED);

      const updated = await tx.governancePolicy.update({
        where: { id: policyId },
        data: { status: PolicyStatus.ARCHIVED, isEnabled: false, updatedBy: context.actorId },
      });

      await tx.auditEvent.create({
        data: {
          action: 'POLICY_ARCHIVED',
          actorEmail: context.actorEmail,
          resource: `policy:${policy.id}`,
          ipAddress: context.ipAddress || '127.0.0.1',
          orgId: context.orgId || 'default',
        },
      });

      return updated;
    });
  }

  static async getHistory(policyId: string) {
    const policy = await prisma.governancePolicy.findUnique({
      where: { id: policyId },
      include: {
        revisions: { orderBy: { version: 'desc' } },
        approvals: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!policy) throw new PolicyWorkflowError('Policy not found', 404);
    return policy;
  }

  private static validateTransition(current: PolicyStatus, target: PolicyStatus) {
    const allowed = this.ALLOWED_TRANSITIONS[current] || [];
    if (!allowed.includes(target)) {
      throw new PolicyWorkflowError(
        `Invalid policy transition: Cannot transition from ${current} to ${target}`,
        400
      );
    }
  }
}
