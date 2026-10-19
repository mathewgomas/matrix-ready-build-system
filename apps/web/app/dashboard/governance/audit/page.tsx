'use client';

import { useEffect, useState } from 'react';

interface AuditLog {
  id: string;
  actorEmail: string;
  action: string;
  resource: string;
  createdAt: string;
}

export default function AuditViewerPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [actionFilter, setActionFilter] = useState('');

  useEffect(() => {
    let ignore = false;
    const controller = new AbortController();

    async function loadLogs() {
      try {
        const url = actionFilter
          ? `/api/admin/governance/audit?action=${encodeURIComponent(actionFilter)}`
          : '/api/admin/governance/audit';

        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) return;

        const data = await res.json();
        if (!ignore) {
          setLogs(data.events || []);
        }
      } catch (err: unknown) {
        if (!ignore && !(err instanceof DOMException && err.name === 'AbortError')) {
          setLogs([]);
        }
      }
    }

    loadLogs();

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [actionFilter]);

  const exportCsv = () => {
    const headers = 'ID,Actor,Action,Resource,Timestamp\n';
    const rows = logs
      .map((l) => `"${l.id}","${l.actorEmail}","${l.action}","${l.resource}","${l.createdAt}"`)
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `audit-export-${Date.now()}.csv`;
    link.click();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Audit Trail</h1>
          <p className="text-sm text-neutral-500">
            Immutable record of security and administrative operations.
          </p>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Filter action (e.g. TOKEN_REUSE_DETECTED)"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="border rounded px-3 py-1.5 text-sm w-72"
          />
          <button
            onClick={exportCsv}
            className="px-3 py-1.5 text-sm border rounded bg-white hover:bg-neutral-50 font-medium"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden bg-white">
        <table className="min-w-full divide-y divide-neutral-200 text-sm">
          <thead className="bg-neutral-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-neutral-600">Timestamp</th>
              <th className="px-4 py-3 text-left font-medium text-neutral-600">Actor</th>
              <th className="px-4 py-3 text-left font-medium text-neutral-600">Action</th>
              <th className="px-4 py-3 text-left font-medium text-neutral-600">Resource</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="px-4 py-3 text-neutral-500">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
                <td className="px-4 py-3 font-medium">{log.actorEmail}</td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex px-2 py-0.5 text-xs rounded font-medium ${
                      log.action.includes('REVOKED') || log.action.includes('DETECTED')
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-neutral-100 text-neutral-800'
                    }`}
                  >
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3 text-neutral-500 font-mono text-xs">{log.resource}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
