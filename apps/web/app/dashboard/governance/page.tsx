'use client';

import React, { useEffect, useState } from 'react';
import type {
  GovernanceOverview,
  GovernancePolicy,
  PromptReview,
  ComplianceViolation,
} from '@repo/schemas';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function GovernanceDashboardPage() {
  const [data, setData] = useState<GovernanceOverview | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadGovernance = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE}/api/governance/overview`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!cancelled) {
          setData(json);
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unknown error');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadGovernance();

    return () => {
      cancelled = true;
    };
  }, []);

  const refreshGovernance = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/governance/overview`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      const res = await fetch(`${API_BASE}/api/governance/reviews/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          reviewerEmail: 'mathe@demo.com',
        }),
      });
      if (!res.ok) throw new Error('Failed to update review status');
      await refreshGovernance();
    } catch (err) {
      console.error(err);
    }
  };

  const policies = data?.policies ?? [];
  const reviews = data?.pendingReviews ?? [];
  const violations = data?.recentViolations ?? [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              Enterprise Trust & Guardrails
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            AI Governance & Compliance
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time PII redaction, prompt risk inspection, model restriction guardrails, and audit
            trails
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={refreshGovernance}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition flex items-center gap-2"
          >
            <span>🔄</span> {loading ? 'Refreshing...' : 'Refresh Governance Telemetry'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          Failed to load governance telemetry: {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Compliance Score</span>
          <div className="text-2xl font-extrabold text-emerald-400">
            {data ? `${data.complianceScorePct}%` : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Enterprise Baseline: {'>'} 95%
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">PII Interceptions</span>
          <div className="text-2xl font-extrabold text-sky-400">
            {data ? data.piiViolationsCount : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Masked at Gateway</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Active Policies</span>
          <div className="text-2xl font-extrabold text-indigo-400">
            {data ? data.activePoliciesCount : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Real-time Enforcement</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Flagged for Review</span>
          <div className="text-2xl font-extrabold text-amber-400">
            {data ? data.flaggedPromptsCount : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Pending Human Review</span>
        </div>
      </div>

      {/* Active Policies & Prompt Inspection Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Governance Policies */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80">
            <h2 className="font-semibold text-slate-200 text-sm">Active Governance Policies</h2>
          </div>
          <div className="p-4 space-y-3">
            {policies.map((pol: GovernancePolicy) => (
              <div
                key={pol.id}
                className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800/80 flex items-center justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">{pol.name}</span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                      {pol.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">{pol.description}</p>
                </div>
                <div className="text-right shrink-0 ml-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    {pol.action}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Prompt Inspection & Risk Queue */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80">
            <h2 className="font-semibold text-slate-200 text-sm">Prompt Review & Risk Queue</h2>
          </div>
          <div className="p-4 space-y-3">
            {reviews.map((rev: PromptReview) => (
              <div
                key={rev.id}
                className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800/80 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300 font-mono">
                    Model: {rev.modelRequested}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      rev.riskScore > 50
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    }`}
                  >
                    Risk Score: {rev.riskScore}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{rev.promptPreview}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-amber-400 font-mono">PII: {rev.piiTypes}</span>
                  {rev.status === 'FLAGGED' ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleReview(rev.id, 'APPROVED')}
                        className="px-2.5 py-1 rounded bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 text-[11px] font-semibold transition"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReview(rev.id, 'REJECTED')}
                        className="px-2.5 py-1 rounded bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 text-[11px] font-semibold transition"
                      >
                        Reject
                      </button>
                    </div>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-500">{rev.status}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Compliance Violations Table */}
      <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80">
          <h2 className="font-semibold text-slate-200 text-sm">
            Recent Policy Violations & Audit Mitigations
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/60 text-slate-400 uppercase font-mono text-[10px] tracking-wider border-b border-slate-800/80">
              <tr>
                <th className="py-3 px-4">Policy</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Violation Type</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {violations.map((v: ComplianceViolation) => (
                <tr key={v.id} className="hover:bg-slate-800/30 transition">
                  <td className="py-3 px-4 font-medium text-white">{v.policyName}</td>
                  <td className="py-3 px-4 font-mono text-slate-400">{v.actorEmail}</td>
                  <td className="py-3 px-4 font-mono text-amber-400">{v.violationType}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        v.severity === 'CRITICAL'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {v.severity}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-400">{v.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
