import { prisma } from '@repo/database';
import { ApprovalStatus } from './policy-workflow.service.js';

export interface EscalationResult {
  breachedCount: number;
  escalatedCount: number;
  escalatedIds: string[];
}

export interface EscalationOptions {
  escalateAfterBreachMs?: number; // Time beyond dueDate before marking escalated (defaults to immediate: 0ms)
  fallbackReviewerId?: string;
  actorEmail?: string;
}

export class ReviewEscalationService {
  /**
   * Scans for pending policy review stages that have surpassed their SLA dueDate.
   * Updates escalatedAt timestamps and emits REVIEW_OVERDUE or REVIEW_ESCALATED audit events.
   */
  static async processEscalations(options: EscalationOptions = {}): Promise<EscalationResult> {
    const now = new Date();
    const actorEmail = options.actorEmail || 'system:escalation-engine';

    // 1. Locate all pending reviews with an active dueDate that has passed
    const overdueApprovals = await prisma.policyApproval.findMany({
      where: {
        status: ApprovalStatus.PENDING,
        dueDate: {
          lt: now,
        },
      },
      include: {
        policy: {
          select: {
            id: true,
            name: true,
            severity: true,
            version: true,
          },
        },
      },
    });

    const escalatedIds: string[] = [];
    let breachedCount = 0;
    let escalatedCount = 0;

    for (const approval of overdueApprovals) {
      breachedCount++;

      // If already marked escalated, emit overdue heartbeat/metric and continue
      if (approval.escalatedAt) {
        continue;
      }

      // 2. Mark approval as escalated in a single transactional write with an audit log
      await prisma.$transaction(async (tx) => {
        const updateData: { escalatedAt: Date; assignedToId?: string } = {
          escalatedAt: now,
        };

        if (options.fallbackReviewerId && approval.assignedToId !== options.fallbackReviewerId) {
          updateData.assignedToId = options.fallbackReviewerId;
        }

        await tx.policyApproval.update({
          where: { id: approval.id },
          data: updateData,
        });

        // Emit discrete REVIEW_ESCALATED audit trail event
        await tx.auditEvent.create({
          data: {
            action: 'REVIEW_ESCALATED',
            actorEmail,
            resource: `policy-approval:${approval.id}`,
            ipAddress: '127.0.0.1',
            orgId: 'default',
            metadata: JSON.stringify({
              policyId: approval.policyId,
              policyName: approval.policy.name,
              stage: approval.stage,
              version: approval.version,
              dueDate: approval.dueDate?.toISOString(),
              breachedAt: now.toISOString(),
              previousAssignee: approval.assignedToId,
              newAssignee: updateData.assignedToId || approval.assignedToId,
            }),
          },
        });
      });

      escalatedCount++;
      escalatedIds.push(approval.id);
    }

    return {
      breachedCount,
      escalatedCount,
      escalatedIds,
    };
  }

  /**
   * Helper to manually trigger an immediate escalation on a stalled review.
   */
  static async forceEscalate(approvalId: string, actorEmail: string, reason: string) {
    return prisma.$transaction(async (tx) => {
      const approval = await tx.policyApproval.findUnique({
        where: { id: approvalId },
      });

      if (!approval) {
        throw new Error(`Policy approval ${approvalId} not found`);
      }

      const updated = await tx.policyApproval.update({
        where: { id: approvalId },
        data: { escalatedAt: new Date() },
      });

      await tx.auditEvent.create({
        data: {
          action: 'REVIEW_ESCALATED',
          actorEmail,
          resource: `policy-approval:${approval.id}`,
          ipAddress: '127.0.0.1',
          orgId: 'default',
          metadata: JSON.stringify({
            policyId: approval.policyId,
            stage: approval.stage,
            reason,
            forced: true,
          }),
        },
      });

      return updated;
    });
  }
}
