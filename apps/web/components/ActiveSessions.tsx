'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/apiClient';

interface Session {
  id: string;
  familyId: string;
  userAgent: string | null;
  ipAddress: string | null;
  lastActiveAt: string;
  createdAt: string;
  isCurrent: boolean;
}

interface SessionsResponse {
  success: boolean;
  data: Session[];
}

function parseUA(ua: string | null): { browser: string; os: string } {
  if (!ua) return { browser: 'Unknown Browser', os: 'Unknown OS' };

  let browser = 'Browser';
  if (ua.includes('Firefox/')) browser = 'Firefox';
  else if (ua.includes('Chrome/') && !ua.includes('Edg/')) browser = 'Chrome';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';
  else if (ua.includes('Edg/')) browser = 'Edge';

  let os = 'OS';
  if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac OS')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

  return { browser, os };
}

export function ActiveSessions() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionPending, setActionPending] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    apiFetch('/api/auth/sessions')
      .then((res: Response) => {
        if (!res.ok) {
          throw new Error(`HTTP error ${res.status}`);
        }
        return res.json() as Promise<SessionsResponse>;
      })
      .then((payload: SessionsResponse) => {
        if (!ignore && payload?.success && Array.isArray(payload.data)) {
          setSessions(payload.data);
        }
      })
      .catch((err: unknown) => {
        if (!ignore) {
          console.error('Failed to load active sessions:', err);
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  const revokeSession = async (familyId: string) => {
    setActionPending(familyId);
    try {
      const res = await apiFetch(`/api/auth/sessions/${familyId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.familyId !== familyId));
      }
    } catch (err: unknown) {
      console.error('Failed to revoke session:', err);
    } finally {
      setActionPending(null);
    }
  };

  const revokeAllOthers = async () => {
    setActionPending('all');
    try {
      const res = await apiFetch('/api/auth/sessions', {
        method: 'DELETE',
      });
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.isCurrent));
      }
    } catch (err: unknown) {
      console.error('Failed to revoke other sessions:', err);
    } finally {
      setActionPending(null);
    }
  };

  if (loading) {
    return <div className="p-4 text-sm text-muted-foreground">Loading active sessions...</div>;
  }

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;

  return (
    <div className="rounded-lg border bg-card p-6 shadow-sm">
      <div className="flex items-center justify-between pb-4 border-b">
        <div>
          <h3 className="text-lg font-semibold">Active Sessions</h3>
          <p className="text-sm text-muted-foreground">
            Manage devices currently authenticated into your account.
          </p>
        </div>
        {otherSessionsCount > 0 && (
          <button
            onClick={revokeAllOthers}
            disabled={actionPending === 'all'}
            className="rounded bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground hover:bg-destructive/90 transition"
          >
            {actionPending === 'all' ? 'Signing out...' : 'Sign out all other devices'}
          </button>
        )}
      </div>

      <div className="divide-y divide-border mt-4">
        {sessions.map((session) => {
          const { browser, os } = parseUA(session.userAgent);
          return (
            <div key={session.familyId} className="flex items-center justify-between py-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm text-foreground">
                    {browser} on {os}
                  </span>
                  {session.isCurrent && (
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      Current Session
                    </span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground flex gap-3">
                  <span>IP: {session.ipAddress || 'Unknown'}</span>
                  <span>•</span>
                  <span>Last active: {new Date(session.lastActiveAt).toLocaleString()}</span>
                </div>
              </div>

              {!session.isCurrent && (
                <button
                  onClick={() => revokeSession(session.familyId)}
                  disabled={actionPending === session.familyId}
                  className="rounded border px-2.5 py-1 text-xs font-medium hover:bg-muted transition"
                >
                  {actionPending === session.familyId ? 'Revoking...' : 'Revoke'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
