import type { AuditEventsResponse } from '../types/governance';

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

export type { AuditEventsResponse };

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

export function getCsrfToken(): string | undefined {
  if (typeof document === 'undefined') return undefined;

  const cookie = document.cookie
    .split('; ')
    .find((row) => row.startsWith('csrf_token=') || row.startsWith('__Host-csrf_token='));

  if (!cookie) return undefined;

  // Extract raw portion before HMAC signature: "<rawToken>.<hmac>"
  const fullVal = decodeURIComponent(cookie.split('=')[1] ?? '');
  return fullVal.split('.')[0];
}

export async function apiClient<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers.set('X-CSRF-Token', csrfToken);
    }
  }

  const res = await fetch(endpoint, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (res.status === 401 && !endpoint.includes('/api/auth/refresh')) {
    // Optional: trigger refresh flow, which now sends X-CSRF-Token automatically
    const refreshed = await apiClient('/api/auth/refresh', { method: 'POST' });
    if (refreshed) {
      return apiClient<T>(endpoint, options); // Retry original call
    }
  }

  if (!res.ok) {
    throw new Error(`API Error: HTTP ${res.status}`);
  }

  return res.json();
}
