export interface QueueItem {
  id: string;
  policyId: string;
  policyName: string;
  category: string;
  severity: string;
  version: number;
  stage: 'SECURITY' | 'COMPLIANCE' | 'LEGAL';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  assignedToId: string | null;
  dueDate: string | null;
  escalatedAt: string | null;
  slaStatus: 'ON_TIME' | 'BREACHED' | 'ESCALATED';
  createdAt: string;
}

export interface ReviewMetrics {
  totalPending: number;
  onTimeCount: number;
  breachedCount: number;
  escalatedCount: number;
  byStage: Record<string, number>;
}

export interface DriftDetectionResult {
  policyId: string;
  policyName: string;
  driftType: 'ACTION_MISMATCH' | 'SEVERITY_DOWNGRADE' | 'UNAPPROVED_OVERRIDE' | 'POLICY_BYPASS';
  expected: Record<string, unknown>;
  actual: Record<string, unknown>;
  description: string;
}

export interface DriftScanSummary {
  scannedCount: number;
  driftCount: number;
  violationsCreated: number;
  drifts: DriftDetectionResult[];
}

export async function fetchPendingReviews(params?: {
  stage?: string;
  slaStatus?: string;
}): Promise<QueueItem[]> {
  const query = new URLSearchParams(params as Record<string, string>).toString();
  const res = await fetch(`/api/admin/governance/policies/reviews/pending?${query}`, {
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Failed to fetch pending review queue');
  const body = await res.json();
  return body.data;
}

export async function fetchMyReviews(): Promise<QueueItem[]> {
  const res = await fetch('/api/admin/governance/policies/reviews/mine', {
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Failed to fetch assigned reviews');
  const body = await res.json();
  return body.data;
}

export async function fetchReviewMetrics(): Promise<ReviewMetrics> {
  const res = await fetch('/api/admin/governance/policies/reviews/metrics', {
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Failed to fetch review metrics');
  const body = await res.json();
  return body.data;
}

export async function approveStage(policyId: string, comments?: string) {
  const res = await fetch(`/api/admin/governance/policies/${policyId}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ comments }),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || 'Failed to approve stage');
  }
  return res.json();
}

export async function rejectStage(policyId: string, comments: string) {
  const res = await fetch(`/api/admin/governance/policies/${policyId}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ comments }),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || 'Failed to reject stage');
  }
  return res.json();
}

export async function triggerLiveDriftScan(targets: unknown[]): Promise<DriftScanSummary> {
  const res = await fetch('/api/admin/governance/policies/drift/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ targets }),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || 'Failed to execute drift scan');
  }
  const body = await res.json();
  return body.data;
}

export async function assignReviewer(approvalId: string, assignedToId: string) {
  const res = await fetch(`/api/admin/governance/policies/reviews/${approvalId}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ assignedToId }),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || 'Failed to reassign reviewer');
  }
  return res.json();
}

export async function forceEscalateApproval(approvalId: string, reason: string) {
  const res = await fetch(`/api/admin/governance/policies/reviews/${approvalId}/escalate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ reason }),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || 'Failed to escalate review');
  }
  return res.json();
}

export interface PolicyHistoryResponse {
  id: string;
  name: string;
  category: string;
  description: string;
  severity: string;
  action: string;
  version: number;
  status: string;
  isEnabled: boolean;
  revisions: Array<{
    id: string;
    version: number;
    snapshot: Record<string, unknown>;
    createdAt: string;
    createdBy: string;
  }>;
  approvals: Array<{
    id: string;
    stage: 'SECURITY' | 'COMPLIANCE' | 'LEGAL';
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    reviewerId: string | null;
    comments: string | null;
    reviewedAt: string | null;
    createdAt: string;
  }>;
}

export async function fetchPolicyHistory(policyId: string): Promise<PolicyHistoryResponse> {
  const res = await fetch(`/api/admin/governance/policies/${policyId}/history`, {
    credentials: 'include',
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || 'Failed to fetch policy history');
  }
  const body = await res.json();
  return body.data;
}

export async function fetchPolicyAuditEvents(policyId: string) {
  const res = await fetch(`/api/admin/governance/audit?resource=policy:${policyId}`, {
    credentials: 'include',
  });
  if (!res.ok) return [];
  const body = await res.json();
  return body.data || body || [];
}
