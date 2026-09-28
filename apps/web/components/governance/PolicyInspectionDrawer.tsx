'use client';

import React, { useEffect, useState } from 'react';
import {
  fetchPolicyHistory,
  fetchPolicyAuditEvents,
  PolicyHistoryResponse,
} from '@/lib/api/governance-reviews';
import { PolicyDiffViewer } from './PolicyDiffViewer';
import { AuditTimeline, AuditEventItem } from './AuditTimeline';

interface PolicyInspectionDrawerProps {
  policyId: string | null;
  onClose: () => void;
}

export function PolicyInspectionDrawer({ policyId, onClose }: PolicyInspectionDrawerProps) {
  const [history, setHistory] = useState<PolicyHistoryResponse | null>(null);
  const [auditEvents, setAuditEvents] = useState<AuditEventItem[]>([]);
  const [activeTab, setActiveTab] = useState<'PIPELINE' | 'DIFF' | 'AUDIT'>('PIPELINE');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!policyId) return;
    let ignore = false;

    async function loadInspectionData() {
      try {
        setLoading(true);
        setError(null);
        const [histData, auditData] = await Promise.all([
          fetchPolicyHistory(policyId!),
          fetchPolicyAuditEvents(policyId!),
        ]);
        if (!ignore) {
          setHistory(histData);
          setAuditEvents(auditData);
        }
      } catch (err: unknown) {
        if (!ignore) {
          const message =
            err instanceof Error ? err.message : 'Failed to load policy inspection metadata';
          setError(message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    void loadInspectionData();
    return () => {
      ignore = true;
    };
  }, [policyId]);

  if (!policyId) return null;

  const currentSnapshot = history
    ? {
        id: history.id,
        name: history.name,
        category: history.category,
        description: history.description,
        severity: history.severity,
        action: history.action,
        version: history.version,
      }
    : null;

  const previousSnapshot =
    history && history.revisions.length > 1
      ? (history.revisions[1]?.snapshot as unknown as Parameters<
          typeof PolicyDiffViewer
        >[0]['previous'])
      : history && history.revisions.length === 1
        ? (history.revisions[0]?.snapshot as unknown as Parameters<
            typeof PolicyDiffViewer
          >[0]['previous'])
        : null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-end z-50 transition-opacity">
      <div className="w-full max-w-2xl bg-zinc-900 border-l border-zinc-800 h-full flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-zinc-800 flex justify-between items-start">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-bold text-zinc-100">
                {history?.name || 'Policy Inspection'}
              </h2>
              {history && (
                <span className="px-2 py-0.5 text-xs font-mono rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
                  v{history.version}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-1 font-mono">{policyId}</p>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-100 text-lg p-1 rounded-md hover:bg-zinc-800 transition"
          >
            ✕
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-zinc-800 bg-zinc-950/60 px-6 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <button
            onClick={() => setActiveTab('PIPELINE')}
            className={`py-3 px-4 border-b-2 transition ${
              activeTab === 'PIPELINE'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent hover:text-zinc-200'
            }`}
          >
            Approval Pipeline
          </button>
          <button
            onClick={() => setActiveTab('DIFF')}
            className={`py-3 px-4 border-b-2 transition ${
              activeTab === 'DIFF'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent hover:text-zinc-200'
            }`}
          >
            Revision Diff
          </button>
          <button
            onClick={() => setActiveTab('AUDIT')}
            className={`py-3 px-4 border-b-2 transition ${
              activeTab === 'AUDIT'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent hover:text-zinc-200'
            }`}
          >
            Audit Trail ({auditEvents.length})
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="p-12 text-center text-sm text-zinc-500">
              Loading audit records and snapshots...
            </div>
          ) : error ? (
            <div className="p-4 bg-rose-950/50 border border-rose-800 rounded text-rose-300 text-xs">
              {error}
            </div>
          ) : (
            <>
              {activeTab === 'PIPELINE' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-200 mb-3">
                      Multi-Stage Governance Progress
                    </h3>
                    <div className="grid grid-cols-3 gap-3">
                      {(['SECURITY', 'COMPLIANCE', 'LEGAL'] as const).map((stageName) => {
                        const approval = history?.approvals.find((a) => a.stage === stageName);
                        let badgeColor = 'bg-zinc-950 border-zinc-800 text-zinc-500';

                        if (approval?.status === 'APPROVED') {
                          badgeColor = 'bg-emerald-950/60 border-emerald-800 text-emerald-400';
                        } else if (approval?.status === 'PENDING') {
                          badgeColor = 'bg-amber-950/60 border-amber-800 text-amber-400';
                        } else if (approval?.status === 'REJECTED') {
                          badgeColor = 'bg-rose-950/60 border-rose-800 text-rose-400';
                        }

                        return (
                          <div
                            key={stageName}
                            className={`p-3 rounded-lg border ${badgeColor} text-center space-y-1`}
                          >
                            <div className="text-xs font-bold uppercase">{stageName}</div>
                            <div className="text-[11px] font-mono">
                              {approval?.status || 'NOT_STARTED'}
                            </div>
                            {approval?.reviewedAt && (
                              <div className="text-[10px] text-zinc-400">
                                {new Date(approval.reviewedAt).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-zinc-200 mb-3">
                      Approval History Log
                    </h3>
                    {history?.approvals.length === 0 ? (
                      <p className="text-xs text-zinc-500">
                        No approval transactions recorded yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {history?.approvals.map((app) => (
                          <div
                            key={app.id}
                            className="p-3 bg-zinc-950 border border-zinc-800 rounded-md text-xs space-y-1"
                          >
                            <div className="flex justify-between items-center">
                              <span className="font-semibold text-zinc-200">
                                {app.stage} Review
                              </span>
                              <span className="text-zinc-500 font-mono text-[11px]">
                                {new Date(app.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <div className="text-zinc-400">
                              Reviewer:{' '}
                              <span className="text-zinc-300 font-mono">
                                {app.reviewerId || 'UNASSIGNED'}
                              </span>
                            </div>
                            {app.comments && (
                              <p className="text-zinc-300 bg-zinc-900/60 p-2 rounded border border-zinc-800/80 mt-1">
                                &ldquo;{app.comments}&rdquo;
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'DIFF' && currentSnapshot && (
                <PolicyDiffViewer previous={previousSnapshot} current={currentSnapshot} />
              )}

              {activeTab === 'AUDIT' && (
                <div>
                  {auditEvents.length === 0 ? (
                    <p className="text-xs text-zinc-500">
                      No audit telemetry logged for this resource.
                    </p>
                  ) : (
                    <AuditTimeline events={auditEvents} />
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
