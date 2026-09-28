'use client';

import React, { useState } from 'react';
import { approveStage, rejectStage, QueueItem } from '@/lib/api/governance-reviews';
import { useGovernanceReviews } from '@/hooks/useGovernanceReviews';
import { PolicyInspectionDrawer } from '@/components/governance/PolicyInspectionDrawer';
import { WorkloadMetrics } from '@/components/governance/WorkloadMetrics';

export default function ReviewQueuePage() {
  const { queue, metrics, loading, error, reload } = useGovernanceReviews();

  const [selectedItem, setSelectedItem] = useState<QueueItem | null>(null);
  const [actionType, setActionType] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [inspectingPolicyId, setInspectingPolicyId] = useState<string | null>(null);

  async function handleActionSubmit() {
    if (!selectedItem || !actionType) return;
    if (actionType === 'REJECT' && !comments.trim()) {
      alert('Comments are required for rejection.');
      return;
    }

    try {
      setSubmitting(true);
      if (actionType === 'APPROVE') {
        await approveStage(selectedItem.policyId, comments);
      } else {
        await rejectStage(selectedItem.policyId, comments);
      }
      setSelectedItem(null);
      setActionType(null);
      setComments('');
      await reload();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Action failed';
      alert(message);
    } finally {
      setSubmitting(false);
    }
  }

  const getSlaBadge = (status: QueueItem['slaStatus']) => {
    switch (status) {
      case 'ON_TIME':
        return (
          <span className="px-2 py-0.5 text-xs font-semibold rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800">
            ON TIME
          </span>
        );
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
    }
  };

  const getStageBadge = (stage: QueueItem['stage']) => {
    const colors: Record<string, string> = {
      SECURITY: 'bg-blue-950/80 text-blue-400 border-blue-800',
      COMPLIANCE: 'bg-purple-950/80 text-purple-400 border-purple-800',
      LEGAL: 'bg-orange-950/80 text-orange-400 border-orange-800',
    };
    return (
      <span
        className={`px-2 py-0.5 text-xs font-semibold rounded border ${
          colors[stage] || 'bg-zinc-800 text-zinc-300'
        }`}
      >
        {stage}
      </span>
    );
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center border-b border-zinc-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
            Policy Review Operations
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Multi-stage pipeline reviews, assigned workloads, and SLA tracking.
          </p>
        </div>
        <button
          onClick={() => void reload()}
          className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-medium rounded-md transition"
        >
          Refresh Queue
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
              On-Time (SLA)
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
          <h2 className="text-base font-semibold text-zinc-200">Pending Review Worklist</h2>
          <span className="text-xs text-zinc-400">{queue.length} item(s) awaiting action</span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-zinc-500">Loading pending reviews...</div>
        ) : queue.length === 0 ? (
          <div className="p-12 text-center text-sm text-zinc-500">
            All stages are reviewed and up to date.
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
              {queue.map((item) => (
                <tr key={item.id} className="hover:bg-zinc-800/40 transition">
                  <td className="px-6 py-4">
                    <div className="font-medium text-zinc-100">{item.policyName}</div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      {item.category} • v{item.version}
                    </div>
                  </td>
                  <td className="px-6 py-4">{getStageBadge(item.stage)}</td>
                  <td className="px-6 py-4">{getSlaBadge(item.slaStatus)}</td>
                  <td className="px-6 py-4 text-zinc-400 text-xs">
                    {item.dueDate ? new Date(item.dueDate).toLocaleString() : 'No SLA'}
                  </td>
                  <td className="px-6 py-4 text-xs text-zinc-400 font-mono">
                    {item.assignedToId || 'UNASSIGNED'}
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button
                      onClick={() => setInspectingPolicyId(item.policyId)}
                      className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold rounded border border-zinc-700 transition"
                    >
                      Inspect
                    </button>
                    <button
                      onClick={() => {
                        setSelectedItem(item);
                        setActionType('APPROVE');
                      }}
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded transition"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => {
                        setSelectedItem(item);
                        setActionType('REJECT');
                      }}
                      className="px-3 py-1 bg-rose-700 hover:bg-rose-600 text-white text-xs font-semibold rounded transition"
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedItem && actionType && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg max-w-lg w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-zinc-100">
              {actionType === 'APPROVE' ? 'Approve Policy Stage' : 'Reject Policy Stage'}
            </h3>
            <p className="text-sm text-zinc-400">
              Policy: <span className="text-zinc-200 font-medium">{selectedItem.policyName}</span>{' '}
              (Stage: {selectedItem.stage})
            </p>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                Comments {actionType === 'REJECT' ? '(Required)' : '(Optional)'}
              </label>
              <textarea
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder={
                  actionType === 'REJECT'
                    ? 'Specify regulatory or security deficiencies...'
                    : 'Add audit notes...'
                }
                className="w-full h-24 bg-zinc-950 border border-zinc-800 rounded-md p-2.5 text-sm text-zinc-200 focus:outline-none focus:border-zinc-500"
              />
            </div>
            <div className="flex justify-end space-x-3 pt-2">
              <button
                onClick={() => {
                  setSelectedItem(null);
                  setActionType(null);
                }}
                disabled={submitting}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm font-medium rounded-md transition"
              >
                Cancel
              </button>
              <button
                onClick={handleActionSubmit}
                disabled={submitting}
                className={`px-4 py-2 text-sm font-semibold rounded-md transition text-white ${
                  actionType === 'APPROVE'
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-rose-700 hover:bg-rose-600'
                }`}
              >
                {submitting ? 'Submitting...' : `Confirm ${actionType}`}
              </button>
            </div>
          </div>
        </div>
      )}

      <PolicyInspectionDrawer
        policyId={inspectingPolicyId}
        onClose={() => setInspectingPolicyId(null)}
      />
    </div>
  );
}
