const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== 'undefined' && window.location.hostname !== 'localhost'
    ? `http://${window.location.hostname}:4000`
    : 'http://localhost:4000');

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(
      errorBody.error || errorBody.message || `API request failed with status ${res.status}`
    );
  }

  return res.json();
}

export interface AuditEventsResponse {
  events: Array<{
    id: string;
    orgId: string;
    actorEmail: string;
    action: string;
    resource: string;
    metadata?: string | null;
    ipAddress?: string | null;
    createdAt: string;
  }>;
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export async function getGovernancePolicies() {
  return apiFetch('/api/governance/policies');
}

export async function getGovernancePendingReviews() {
  return apiFetch('/api/governance/reviews/pending');
}

export async function getGovernanceViolations(params?: { severity?: string; actorEmail?: string }) {
  const query = new URLSearchParams();
  if (params?.severity && params.severity !== 'ALL') query.set('severity', params.severity);
  if (params?.actorEmail) query.set('actorEmail', params.actorEmail);
  const qs = query.toString();
  return apiFetch(`/api/governance/violations${qs ? `?${qs}` : ''}`);
}

export async function getGovernanceViolationCounts() {
  return apiFetch('/api/governance/violations/counts');
}

export async function getGovernanceAudits() {
  return apiFetch('/api/governance/audits');
}

export async function getGovernanceAutomationStatus() {
  return apiFetch('/api/governance/automation/status');
}

export async function getGovernanceAuditEvents(params?: {
  actor?: string;
  action?: string;
  page?: number;
  limit?: number;
}): Promise<AuditEventsResponse> {
  const query = new URLSearchParams();
  if (params?.actor) query.set('actor', params.actor);
  if (params?.action && params.action !== 'ALL') query.set('action', params.action);
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return apiFetch(`/api/governance/audit-events${qs ? `?${qs}` : ''}`);
}

export async function updateGovernancePolicy(id: string, data: Record<string, unknown>) {
  return apiFetch(`/api/governance/policies/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function decideGovernanceReview(
  id: string,
  action: 'approve' | 'reject',
  reviewerEmail = 'auditor@demo.com'
) {
  return apiFetch(`/api/governance/reviews/${id}/${action}`, {
    method: 'POST',
    body: JSON.stringify({ reviewerEmail }),
  });
}

export async function triggerGovernanceSweep() {
  return apiFetch('/api/governance/automation/run', {
    method: 'POST',
  });
}

export async function generateGovernanceReport(framework: string) {
  return apiFetch('/api/governance/audits/generate', {
    method: 'POST',
    body: JSON.stringify({ framework }),
  });
}
