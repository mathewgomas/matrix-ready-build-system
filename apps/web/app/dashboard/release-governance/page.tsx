'use client';

import React, { useEffect, useState } from 'react';
import type { ReleaseGovernancePayload, ReleaseItem } from '@repo/schemas';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function ReleaseGovernancePage() {
  const [data, setData] = useState<ReleaseGovernancePayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refreshGovernance = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/releases/governance`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} failed to fetch governance data`);
      }
      const json: ReleaseGovernancePayload = await res.json();
      setData(json);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadGovernance = async () => {
      try {
        setLoading(true);

        const res = await fetch(`${API_BASE}/api/releases/governance`);

        if (!res.ok) {
          throw new Error(`HTTP ${res.status} failed to fetch governance data`);
        }

        const json: ReleaseGovernancePayload = await res.json();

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

  const handleRollback = async (id: string) => {
    try {
      setActionLoading(true);
      await fetch(`${API_BASE}/api/releases/${id}/rollback`, {
        method: 'POST',
      });
      await refreshGovernance();
    } catch (err) {
      console.error('Failed to trigger rollback:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handlePromote = async (id: string) => {
    try {
      setActionLoading(true);
      await fetch(`${API_BASE}/api/releases/${id}/promote`, {
        method: 'POST',
      });
      await refreshGovernance();
    } catch (err) {
      console.error('Failed to promote canary:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const dora = data?.dora;
  const canary = data?.activeCanary;
  const releases = data?.recentReleases ?? [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              CI/CD & Deployment Safety
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            Release Governance & Canary Gatekeeper
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Continuous verification, DORA performance rating, and automated circuit-breaker
            rollbacks
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={refreshGovernance}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition flex items-center gap-2"
          >
            <span>🔄</span> {loading ? 'Refreshing...' : 'Refresh Telemetry'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          Failed to load release telemetry: {error}
        </div>
      )}

      {/* DORA KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Deployment Frequency</span>
          <div className="text-2xl font-extrabold text-emerald-400">
            {dora ? `${dora.deploymentFrequencyPerWeek}/wk` : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Rating: {dora?.doraRating ?? 'ELITE'}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Lead Time for Changes</span>
          <div className="text-2xl font-extrabold text-sky-400">
            {dora ? `${dora.leadTimeForChangesHours}h` : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Commit to Production</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Change Failure Rate</span>
          <div className="text-2xl font-extrabold text-amber-400">
            {dora ? `${dora.changeFailureRatePercent}%` : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Target: {'<'} 5.0%</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Mean Time to Restore (MTTR)</span>
          <div className="text-2xl font-extrabold text-purple-400">
            {dora ? `${dora.meanTimeToRestoreMinutes}m` : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Incident Recovery</span>
        </div>
      </div>

      {/* Active Canary Gatekeeper Section */}
      {canary && (
        <div className="p-5 rounded-xl border border-indigo-500/30 bg-indigo-950/20 backdrop-blur-sm relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <h3 className="text-base font-bold text-white">
                  Active Canary Flight: {canary.version}
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                  {canary.canaryTrafficPct}% Traffic Allocation
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Commit: <code className="font-mono text-slate-300">{canary.commitSha}</code> • Tail
                Latency (p95): {canary.canaryLatencyP95}ms • Error Rate: {canary.canaryErrorRate}%
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePromote(canary.id)}
                disabled={actionLoading}
                className="px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition flex items-center gap-1.5 shadow-sm"
              >
                <span>🚀</span> Promote to 100%
              </button>
              <button
                type="button"
                onClick={() => handleRollback(canary.id)}
                disabled={actionLoading}
                className="px-3 py-1.5 rounded-md text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition flex items-center gap-1.5 shadow-sm"
              >
                <span>⛔</span> Rollback Canary
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Release History Table */}
      <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <h2 className="font-semibold text-slate-200 text-sm">Release & Deployment History</h2>
          <span className="text-xs text-slate-400">Showing last {releases.length} releases</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/60 text-slate-400 uppercase font-mono text-[10px] tracking-wider border-b border-slate-800/80">
              <tr>
                <th className="py-3 px-4">Version</th>
                <th className="py-3 px-4">Commit</th>
                <th className="py-3 px-4">Environment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Lead Time</th>
                <th className="py-3 px-4">Deployed At</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {releases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-500">
                    No release history found.
                  </td>
                </tr>
              ) : (
                releases.map((rel: ReleaseItem) => (
                  <tr key={rel.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-4 font-semibold text-white">{rel.version}</td>
                    <td className="py-3 px-4 font-mono text-slate-400">{rel.commitSha}</td>
                    <td className="py-3 px-4 text-slate-300">{rel.environment}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          rel.status === 'SUCCESS'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : rel.status === 'CANARY_ACTIVE'
                              ? 'bg-sky-500/10 text-sky-400 border border-sky-500/30'
                              : rel.status === 'ROLLED_BACK'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {rel.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono">{rel.leadTimeHours}h</td>
                    <td className="py-3 px-4 text-slate-400">
                      {new Date(rel.deployedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      {rel.status === 'CANARY_ACTIVE' && (
                        <button
                          type="button"
                          onClick={() => handleRollback(rel.id)}
                          className="text-rose-400 hover:text-rose-300 font-semibold"
                        >
                          Emergency Rollback
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
