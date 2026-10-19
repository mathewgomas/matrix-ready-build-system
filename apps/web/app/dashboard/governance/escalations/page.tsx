'use client';

import React, { useState, useMemo } from 'react';
import { assignReviewer, QueueItem } from '@/lib/api/governance-reviews';
import { useGovernanceReviews } from '@/hooks/useGovernanceReviews';
import { WorkloadMetrics } from '@/components/governance/WorkloadMetrics';

export default function EscalationsPage() {
  const { queue, metrics, loading, error, reload } = useGovernanceReviews();

  const [selectedApproval, setSelectedApproval] = useState<QueueItem | null>(null);
  const [reassignTarget, setReassignTarget] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Focus on breached and escalated SLA items first
  const items = useMemo(() => {
    const critical = queue.filter((q) => q.slaStatus === 'BREACHED' || q.slaStatus === 'ESCALATED');
    return critical.length > 0 ? critical : queue;
  }, [queue]);

  const closeModal = () => {
    setSelectedApproval(null);
    setReassignTarget('');
  };

  async function handleReassignSubmit() {
    if (!selectedApproval || !reassignTarget.trim()) return;
    try {
      setSubmitting(true);
      await assignReviewer(selectedApproval.id, reassignTarget.trim());
      closeModal();
      await reload();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to reassign reviewer';
      alert(message);
    } finally {
      setSubmitting(false);
    }
  }

  const getSlaBadge = (status: QueueItem['slaStatus']) => {
    switch (status) {
      case 'BREACHED':
        return (
          <span className="px-2 py-0.5 text-xs font-semibold rounded bg-amber-950/80 text-amber-400 border border-amber-800">
            BREACHED
          </span>
        );
      case 'ESCALATED':
        return (
          <span className="px-2 py-0.5 text-xs font-semibold rounded bg-rose-950/80 text-rose-400 border border-rose-800">
            ESCALATED
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 text-xs font-semibold rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center border-b border-zinc-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">SLA Escalation Center</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Prioritized tracking of breached reviews, SLA overruns, and administrative reassignment.
          </p>
        </div>
        <button
          onClick={() => void reload()}
          className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-medium rounded-md transition"
        >
          Refresh Escalations
        </button>
      </div>

      {metrics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
            <div className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
              Total Pending
            </div>
            <div className="mt-2 text-3xl font-bold text-zinc-100">{metrics.totalPending}</div>
          </div>
          <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
            <div className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
              On-Time
            </div>
            <div className="mt-2 text-3xl font-bold text-emerald-400">{metrics.onTimeCount}</div>
          </div>
          <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
            <div className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
              Breached
            </div>
            <div className="mt-2 text-3xl font-bold text-amber-400">{metrics.breachedCount}</div>
          </div>
          <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
            <div className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
              Escalated
            </div>
            <div className="mt-2 text-3xl font-bold text-rose-400">{metrics.escalatedCount}</div>
          </div>
        </div>
      )}

      {metrics && <WorkloadMetrics metrics={metrics} />}

      {error && (
        <div className="p-4 bg-rose-950/50 border border-rose-800 rounded-lg text-rose-300 text-sm">
          {error}
        </div>
      )}

      <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center">
          <h2 className="text-base font-semibold text-zinc-200">Critical Reviews Queue</h2>
          <span className="text-xs text-zinc-400">{items.length} critical item(s)</span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-zinc-500">Loading escalations...</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-sm text-zinc-500">
            No breached or escalated policy stages found.
          </div>
        ) : (
          <table className="w-full text-left text-sm text-zinc-300">
            <thead className="bg-zinc-950/60 text-xs uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-6 py-3">Policy</th>
                <th className="px-6 py-3">Stage</th>
                <th className="px-6 py-3">SLA Status</th>
                <th className="px-6 py-3">Due Date</th>
                <th className="px-6 py-3">Assignee</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-zinc-800/40 transition">
                  <td className="px-6 py-4">
                    <div className="font-medium text-zinc-100">{item.policyName}</div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      {item.category} • v{item.version}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-0.5 text-xs font-semibold rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
                      {item.stage}
                    </span>
                  </td>
                  <td className="px-6 py-4">{getSlaBadge(item.slaStatus)}</td>
                  <td className="px-6 py-4 text-zinc-400 text-xs">
                    {item.dueDate ? new Date(item.dueDate).toLocaleString() : 'No SLA'}
                  </td>
                  <td className="px-6 py-4 text-xs text-zinc-400 font-mono">
                    {item.assignedToId || 'UNASSIGNED'}
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button
                      onClick={() => setSelectedApproval(item)}
                      className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold rounded border border-zinc-700 transition"
                    >
                      Reassign
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedApproval && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-zinc-100">Reassign Reviewer</h3>
            <p className="text-sm text-zinc-400">
              Policy:{' '}
              <span className="text-zinc-200 font-medium">{selectedApproval.policyName}</span>
            </p>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                New Assignee ID / Email
              </label>
              <input
                type="text"
                value={reassignTarget}
                onChange={(e) => setReassignTarget(e.target.value)}
                placeholder="reviewer@example.com"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-md p-2.5 text-sm text-zinc-200 focus:outline-none focus:border-zinc-500"
              />
            </div>
            <div className="flex justify-end space-x-3 pt-2">
              <button
                onClick={closeModal}
                disabled={submitting}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm font-medium rounded-md transition"
              >
                Cancel
              </button>
              <button
                onClick={handleReassignSubmit}
                disabled={submitting || !reassignTarget.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-md transition disabled:opacity-50"
              >
                {submitting ? 'Reassigning...' : 'Confirm Reassign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
