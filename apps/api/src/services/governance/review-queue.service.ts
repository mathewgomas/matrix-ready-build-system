import { prisma } from '@repo/database';

export const ApprovalStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
} as const;
export type ApprovalStatus = (typeof ApprovalStatus)[keyof typeof ApprovalStatus];

export const ApprovalStage = {
  SECURITY: 'SECURITY',
  COMPLIANCE: 'COMPLIANCE',
  LEGAL: 'LEGAL',
} as const;
export type ApprovalStage = (typeof ApprovalStage)[keyof typeof ApprovalStage];

export type SlaStatus = 'ON_TIME' | 'BREACHED' | 'ESCALATED';

export interface ReviewQueueFilter {
  assignedToId?: string;
  stage?: ApprovalStage;
  slaStatus?: SlaStatus;
}

export interface QueueItemResult {
  id: string;
  policyId: string;
  policyName: string;
  category: string;
  severity: string;
  version: number;
  stage: string;
  status: string;
  assignedToId: string | null;
  reviewerId: string | null;
  dueDate: string | null;
  escalatedAt: string | null;
  slaStatus: SlaStatus;
  comments: string | null;
  createdAt: string;
}

export class ReviewQueueService {
  /**
   * Computes the derived SLA status based on current time, dueDate, and escalatedAt.
   */
  static computeSlaStatus(
    dueDate: Date | null,
    escalatedAt: Date | null,
    now = new Date()
  ): SlaStatus {
    if (escalatedAt) return 'ESCALATED';
    if (dueDate && now > dueDate) return 'BREACHED';
    return 'ON_TIME';
  }

  static async getQueue(filter: ReviewQueueFilter = {}): Promise<QueueItemResult[]> {
    const where: NonNullable<Parameters<typeof prisma.policyApproval.findMany>[0]>['where'] = {
      status: ApprovalStatus.PENDING,
    };

    if (filter.assignedToId) {
      where.assignedToId = filter.assignedToId;
    }
    if (filter.stage) {
      where.stage = filter.stage;
    }

    const approvals = await prisma.policyApproval.findMany({
      where,
      include: {
        policy: {
          select: {
            id: true,
            name: true,
            category: true,
            severity: true,
            version: true,
          },
        },
      },
      orderBy: { dueDate: 'asc' },
    });

    const now = new Date();

    const items: QueueItemResult[] = approvals.map((approval) => ({
      id: approval.id,
      policyId: approval.policyId,
      policyName: approval.policy?.name ?? 'Unknown Policy',
      category: approval.policy?.category ?? 'GENERAL',
      severity: approval.policy?.severity ?? 'LOW',
      version: approval.version ?? approval.policy?.version ?? 1,
      stage: approval.stage,
      status: approval.status,
      slaStatus: this.computeSlaStatus(approval.dueDate, approval.escalatedAt, now),
      dueDate: approval.dueDate ? approval.dueDate.toISOString() : null,
      assignedToId: approval.assignedToId ?? null,
      reviewerId: approval.reviewerId ?? null,
      escalatedAt: approval.escalatedAt ? approval.escalatedAt.toISOString() : null,
      comments: approval.comments ?? null,
      createdAt: approval.createdAt.toISOString(),
    }));

    if (filter.slaStatus) {
      return items.filter((item) => item.slaStatus === filter.slaStatus);
    }

    return items;
  }

  /**
   * Returns pending reviews assigned specifically to a single reviewer.
   */
  static async getMyReviews(reviewerId: string): Promise<QueueItemResult[]> {
    return this.getQueue({ assignedToId: reviewerId });
  }

  /**
   * Reassigns an approval stage to a new reviewer.
   */
  static async assignReviewer(approvalId: string, assignedToId: string) {
    return prisma.policyApproval.update({
      where: { id: approvalId },
      data: { assignedToId },
    });
  }

  /**
   * Workload aggregation for governance administrators.
   */
  static async getWorkloadMetrics() {
    const pending = await prisma.policyApproval.findMany({
      where: { status: ApprovalStatus.PENDING },
      select: {
        stage: true,
        assignedToId: true,
        dueDate: true,
        escalatedAt: true,
      },
    });

    const now = new Date();
    const byStage: Record<string, number> = {};
    let breachedCount = 0;
    let escalatedCount = 0;
    let onTimeCount = 0;

    for (const item of pending) {
      byStage[item.stage] = (byStage[item.stage] || 0) + 1;
      const sla = this.computeSlaStatus(item.dueDate, item.escalatedAt, now);
      if (sla === 'ESCALATED') escalatedCount++;
      else if (sla === 'BREACHED') breachedCount++;
      else onTimeCount++;
    }

    return {
      totalPending: pending.length,
      onTimeCount,
      breachedCount,
      escalatedCount,
      byStage,
    };
  }
}
