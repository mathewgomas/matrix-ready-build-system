import { prisma } from '../prisma.js';

export interface CreateAuditEventInput {
  orgId: string;
  actorEmail: string;
  action: string;
  resource: string;
  metadata?: string | null;
  ipAddress?: string | null;
}

export interface ListAuditEventsQuery {
  actor?: string;
  action?: string;
  orgId?: string;
  page?: number;
  limit?: number;
}

export interface CreatePromptReviewInput {
  promptPreview: string;
  modelRequested: string;
  riskScore: number;
  piiDetected: boolean;
  piiTypes: string;
  status?: string;
  reviewerEmail?: string | null;
  reviewedAt?: Date | null;
}

export interface CreateViolationInput {
  policyId: string;
  actorEmail: string;
  violationType: string;
  detail: string;
  mitigation?: string | null;
  severity: string;
}

export interface CreateAuditInput {
  framework: string;
  score: number;
  findings: string;
}

export interface RecordMetricInput {
  key: string;
  value: number;
  labels?: string | null;
}

export interface ViolationSeverityCount {
  severity: string;
  _count: {
    id: number;
  };
}

export interface ReviewStatusCount {
  status: string;
  _count: {
    id: number;
  };
}

export class GovernanceRepository {
  // ---------------------------------------------------------------------------
  // GovernancePolicy Methods (Step 5)
  // ---------------------------------------------------------------------------

  async listPolicies() {
    return prisma.governancePolicy.findMany();
  }

  async getPolicy(id: string) {
    return prisma.governancePolicy.findUnique({
      where: { id },
    });
  }

  async createPolicy(data: any) {
    return prisma.governancePolicy.create({
      data,
    });
  }

  async updatePolicy(id: string, data: any) {
    return prisma.governancePolicy.update({
      where: { id },
      data,
    });
  }

  async deletePolicy(id: string) {
    return prisma.governancePolicy.delete({
      where: { id },
    });
  }

  // ---------------------------------------------------------------------------
  // ComplianceViolation Methods (Step 6)
  // ---------------------------------------------------------------------------

  async createViolation(data: CreateViolationInput) {
    return prisma.complianceViolation.create({
      data,
    });
  }

  async listViolations() {
    return prisma.complianceViolation.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getViolation(id: string) {
    return prisma.complianceViolation.findUnique({
      where: { id },
    });
  }

  async violationsByPolicy(policyId: string) {
    return prisma.complianceViolation.findMany({
      where: {
        policyId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async violationsBySeverity(severity: string) {
    return prisma.complianceViolation.findMany({
      where: {
        severity,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async violationsByActor(actorEmail: string) {
    return prisma.complianceViolation.findMany({
      where: {
        actorEmail,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async violationCounts(): Promise<ViolationSeverityCount[]> {
    const rows = await prisma.complianceViolation.groupBy({
      by: ['severity'],
      _count: {
        id: true,
      },
    });

    return rows as unknown as ViolationSeverityCount[];
  }

  async deleteViolation(id: string) {
    return prisma.complianceViolation.delete({
      where: { id },
    });
  }

  // ---------------------------------------------------------------------------
  // PromptReview Methods (Step 7)
  // ---------------------------------------------------------------------------

  async createReview(data: CreatePromptReviewInput) {
    return prisma.promptReview.create({
      data,
    });
  }

  async listReviews() {
    return prisma.promptReview.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getReview(id: string) {
    return prisma.promptReview.findUnique({
      where: { id },
    });
  }

  async approveReview(id: string, reviewerEmail: string) {
    return prisma.promptReview.update({
      where: { id },
      data: {
        status: 'APPROVED',
        reviewerEmail,
        reviewedAt: new Date(),
      },
    });
  }

  async rejectReview(id: string, reviewerEmail: string) {
    return prisma.promptReview.update({
      where: { id },
      data: {
        status: 'REJECTED',
        reviewerEmail,
        reviewedAt: new Date(),
      },
    });
  }

  async reviewsByStatus(status: string) {
    return prisma.promptReview.findMany({
      where: {
        status,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async reviewsByReviewer(reviewerEmail: string) {
    return prisma.promptReview.findMany({
      where: {
        reviewerEmail,
      },
      orderBy: {
        reviewedAt: 'desc',
      },
    });
  }

  async pendingReviews() {
    return prisma.promptReview.findMany({
      where: {
        status: 'FLAGGED',
      },
      orderBy: {
        riskScore: 'desc',
      },
    });
  }

  async reviewCounts(): Promise<ReviewStatusCount[]> {
    const rows = await prisma.promptReview.groupBy({
      by: ['status'],
      _count: {
        id: true,
      },
    });

    return rows as unknown as ReviewStatusCount[];
  }

  async deleteReview(id: string) {
    return prisma.promptReview.delete({
      where: { id },
    });
  }

  // ---------------------------------------------------------------------------
  // ComplianceAudit Methods (Step 8)
  // ---------------------------------------------------------------------------

  async createAudit(data: CreateAuditInput) {
    return prisma.complianceAudit.create({
      data,
    });
  }

  async listAudits() {
    return prisma.complianceAudit.findMany({
      orderBy: {
        generatedAt: 'desc',
      },
    });
  }

  async getAudit(id: string) {
    return prisma.complianceAudit.findUnique({
      where: { id },
    });
  }

  async auditsByFramework(framework: string) {
    return prisma.complianceAudit.findMany({
      where: { framework },
      orderBy: {
        generatedAt: 'desc',
      },
    });
  }

  async getLatestAudit(framework: string) {
    return prisma.complianceAudit.findFirst({
      where: { framework },
      orderBy: {
        generatedAt: 'desc',
      },
    });
  }

  async deleteAudit(id: string) {
    return prisma.complianceAudit.delete({
      where: { id },
    });
  }

  // ---------------------------------------------------------------------------
  // GovernanceMetric Methods (Step 9)
  // ---------------------------------------------------------------------------

  async recordMetric(data: RecordMetricInput) {
    return prisma.governanceMetric.create({
      data,
    });
  }

  async getMetricHistory(key: string, limit = 50) {
    return prisma.governanceMetric.findMany({
      where: { key },
      orderBy: {
        timestamp: 'desc',
      },
      take: limit,
    });
  }

  async getLatestMetric(key: string) {
    return prisma.governanceMetric.findFirst({
      where: { key },
      orderBy: {
        timestamp: 'desc',
      },
    });
  }

  async getMetricsSince(key: string, since: Date) {
    return prisma.governanceMetric.findMany({
      where: {
        key,
        timestamp: {
          gte: since,
        },
      },
      orderBy: {
        timestamp: 'asc',
      },
    });
  }

  async createAuditEvent(data: CreateAuditEventInput) {
    return prisma.auditEvent.create({
      data,
    });
  }

  async listAuditEvents(query?: ListAuditEventsQuery) {
    const page = Math.max(Number(query?.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query?.limit) || 25, 1), 100);
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query?.actor) where.actorEmail = query.actor;
    if (query?.action) where.action = query.action;
    if (query?.orgId) where.orgId = query.orgId;

    const [total, events] = await Promise.all([
      prisma.auditEvent.count({ where }),
      prisma.auditEvent.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
      }),
    ]);

    return {
      events,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getAuditEvent(id: string) {
    return prisma.auditEvent.findUnique({
      where: { id },
    });
  }
}

export const governanceRepository = new GovernanceRepository();
