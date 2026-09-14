import type { GovernancePolicy, PromptReview, ComplianceViolation } from '@repo/schemas';

export type ComplianceFramework = 'SOC2' | 'GDPR' | 'HIPAA' | 'NIST_AI_RMF' | 'ISO27001';
export type ExportFormat = 'json' | 'csv' | 'markdown';

export interface DashboardMetrics {
  complianceScorePct: number;
  piiViolationsCount: number;
  activePoliciesCount: number;
  flaggedPromptsCount: number;
}

export interface AuditRecord {
  id: string;
  framework: string;
  score: number;
  overallScore?: number;
  findings: string;
  generatedAt?: string;
  createdAt?: string;
}

export interface AutomationStatus {
  active: boolean;
  lastRun: {
    timestamp: string;
    frameworksAudited: string[];
    staleReviewsFlagged: number;
    metricsRecorded: number;
    durationMs: number;
  } | null;
}

export interface AuditEventItem {
  id: string;
  orgId: string;
  actorEmail: string;
  action: string;
  resource: string;
  metadata?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

export interface AuditEventsResponse {
  events: AuditEventItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export type { GovernancePolicy, PromptReview, ComplianceViolation };
