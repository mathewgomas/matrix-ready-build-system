import { prisma } from '@repo/database';
import type {
  GovernanceOverview,
  GovernancePolicy,
  AuditEvent,
  PromptReview,
  ComplianceViolation,
  ReviewPromptInput,
} from '@repo/schemas';

interface RawPolicyRow {
  id: string;
  name: string;
  category: 'PII' | 'SAFETY' | 'COMPLIANCE' | 'MODEL_RESTRICTION';
  description: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  action: 'BLOCK' | 'REDACT' | 'WARN' | 'AUDIT';
  isEnabled: boolean;
}

interface RawAuditRow {
  id: string;
  orgId: string;
  actorEmail: string;
  action: string;
  resource: string;
  metadata: string | null;
  createdAt: Date;
}

interface RawPromptReviewRow {
  id: string;
  promptPreview: string;
  modelRequested: string;
  riskScore: number;
  piiDetected: boolean;
  piiTypes: string;
  status: 'FLAGGED' | 'APPROVED' | 'REJECTED';
  reviewerEmail: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
}

interface RawViolationRow {
  id: string;
  policyId: string;
  actorEmail: string;
  violationType: string;
  detail: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  createdAt: Date;
  policy: {
    name: string;
  };
}

export class GovernanceService {
  static async getOverview(): Promise<GovernanceOverview> {
    const policies = (await prisma.governancePolicy.findMany({
      orderBy: { createdAt: 'desc' },
    })) as unknown as RawPolicyRow[];

    const auditEvents = (await prisma.auditEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: 15,
    })) as unknown as RawAuditRow[];

    const promptReviews = (await prisma.promptReview.findMany({
      orderBy: { createdAt: 'desc' },
      take: 15,
    })) as unknown as RawPromptReviewRow[];

    const violations = (await prisma.complianceViolation.findMany({
      include: { policy: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 15,
    })) as unknown as RawViolationRow[];

    const mappedPolicies: GovernancePolicy[] = policies.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      description: p.description,
      severity: p.severity,
      action: p.action,
      isEnabled: p.isEnabled,
    }));

    const mappedAuditEvents: AuditEvent[] = auditEvents.map((a) => ({
      id: a.id,
      orgId: a.orgId,
      actorEmail: a.actorEmail,
      action: a.action,
      resource: a.resource,
      metadata: a.metadata,
      createdAt: a.createdAt.toISOString(),
    }));

    const mappedReviews: PromptReview[] = promptReviews.map((r) => ({
      id: r.id,
      promptPreview: r.promptPreview,
      modelRequested: r.modelRequested,
      riskScore: r.riskScore,
      piiDetected: r.piiDetected,
      piiTypes: r.piiTypes,
      status: r.status,
      reviewerEmail: r.reviewerEmail,
      reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
    }));

    const mappedViolations: ComplianceViolation[] = violations.map((v) => ({
      id: v.id,
      policyId: v.policyId,
      policyName: v.policy.name,
      actorEmail: v.actorEmail,
      violationType: v.violationType,
      detail: v.detail,
      severity: v.severity,
      createdAt: v.createdAt.toISOString(),
    }));

    const piiViolationsCount = mappedViolations.filter((v) =>
      v.violationType.includes('PII')
    ).length;

    const pendingFlaggedCount = mappedReviews.filter((r) => r.status === 'FLAGGED').length;

    return {
      complianceScorePct: 96.8,
      piiViolationsCount,
      activePoliciesCount: mappedPolicies.filter((p) => p.isEnabled).length,
      flaggedPromptsCount: pendingFlaggedCount,
      policies: mappedPolicies,
      recentAuditEvents: mappedAuditEvents,
      pendingReviews: mappedReviews,
      recentViolations: mappedViolations,
    };
  }

  static async reviewPrompt(id: string, input: ReviewPromptInput) {
    return prisma.promptReview.update({
      where: { id },
      data: {
        status: input.status,
        reviewerEmail: input.reviewerEmail,
        reviewedAt: new Date(),
      },
    });
  }

  static async togglePolicy(id: string, isEnabled: boolean) {
    return prisma.governancePolicy.update({
      where: { id },
      data: { isEnabled },
    });
  }
}
