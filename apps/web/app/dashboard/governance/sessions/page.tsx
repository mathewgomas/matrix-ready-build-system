'use client';

import { useEffect, useState } from 'react';

interface SessionItem {
  id: string;
  userEmail: string;
  userAgent: string;
  ipAddress: string;
  lastActiveAt: string;
  riskLevel: string;
}

export default function AdminSessionsPage() {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSessions = async () => {
    try {
      const res = await fetch('/api/admin/governance/sessions');
      const data = await res.json();
      setSessions(data.sessions || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleRevoke = async (id: string) => {
    await fetch(`/api/admin/governance/sessions/${id}/revoke`, { method: 'POST' });
    fetchSessions();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Active Sessions</h1>
          <p className="text-sm text-neutral-500">
            Monitor and revoke live authentication tokens across the enterprise.
          </p>
        </div>
        <button
          onClick={fetchSessions}
          className="px-3 py-1.5 text-sm bg-neutral-900 text-white rounded hover:bg-neutral-800"
        >
          Refresh
        </button>
      </div>

      <div className="border rounded-lg overflow-hidden bg-white">
        <table className="min-w-full divide-y divide-neutral-200 text-sm">
          <thead className="bg-neutral-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-neutral-600">User</th>
              <th className="px-4 py-3 text-left font-medium text-neutral-600">IP Address</th>
              <th className="px-4 py-3 text-left font-medium text-neutral-600">Client / Agent</th>
              <th className="px-4 py-3 text-left font-medium text-neutral-600">Last Active</th>
              <th className="px-4 py-3 text-left font-medium text-neutral-600">Risk</th>
              <th className="px-4 py-3 text-right font-medium text-neutral-600">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {sessions.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-medium">{s.userEmail}</td>
                <td className="px-4 py-3 text-neutral-500">{s.ipAddress || 'Unknown'}</td>
                <td className="px-4 py-3 max-w-xs truncate text-neutral-500" title={s.userAgent}>
                  {s.userAgent || 'Unknown'}
                </td>
                <td className="px-4 py-3 text-neutral-500">
                  {new Date(s.lastActiveAt).toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex px-2 py-0.5 text-xs rounded font-medium ${
                      s.riskLevel === 'HIGH'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-green-100 text-green-700'
                    }`}
                  >
                    {s.riskLevel}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => handleRevoke(s.id)}
                    className="text-red-600 hover:text-red-800 font-medium text-xs"
                  >
                    Revoke
                  </button>
                </td>
              </tr>
            ))}
            {sessions.length === 0 && !loading && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-neutral-500">
                  No active sessions found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
