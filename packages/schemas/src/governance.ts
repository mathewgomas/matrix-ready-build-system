import { z } from 'zod';

export const governancePolicySchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.enum(['PII', 'SAFETY', 'COMPLIANCE', 'MODEL_RESTRICTION']),
  description: z.string(),
  severity: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']),
  action: z.enum(['BLOCK', 'REDACT', 'WARN', 'AUDIT']),
  isEnabled: z.boolean(),
});

export const auditEventSchema = z.object({
  id: z.string(),
  orgId: z.string(),
  actorEmail: z.string(),
  action: z.string(),
  resource: z.string(),
  metadata: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const promptReviewSchema = z.object({
  id: z.string(),
  promptPreview: z.string(),
  modelRequested: z.string(),
  riskScore: z.number(),
  piiDetected: z.boolean(),
  piiTypes: z.string(),
  status: z.enum(['FLAGGED', 'APPROVED', 'REJECTED']),
  reviewerEmail: z.string().nullable().optional(),
  reviewedAt: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const complianceViolationSchema = z.object({
  id: z.string(),
  policyId: z.string(),
  policyName: z.string(),
  actorEmail: z.string(),
  violationType: z.string(),
  detail: z.string(),
  severity: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']),
  createdAt: z.string(),
});

export const governanceOverviewSchema = z.object({
  complianceScorePct: z.number(),
  piiViolationsCount: z.number(),
  activePoliciesCount: z.number(),
  flaggedPromptsCount: z.number(),
  policies: z.array(governancePolicySchema),
  recentAuditEvents: z.array(auditEventSchema),
  pendingReviews: z.array(promptReviewSchema),
  recentViolations: z.array(complianceViolationSchema),
});

export const reviewPromptInputSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  reviewerEmail: z.string().email(),
});

export type GovernancePolicy = z.infer<typeof governancePolicySchema>;
export type AuditEvent = z.infer<typeof auditEventSchema>;
export type PromptReview = z.infer<typeof promptReviewSchema>;
export type ComplianceViolation = z.infer<typeof complianceViolationSchema>;
export type GovernanceOverview = z.infer<typeof governanceOverviewSchema>;
export type ReviewPromptInput = z.infer<typeof reviewPromptInputSchema>;
