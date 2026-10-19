'use client';

import React, { useEffect, useState } from 'react';
import type { ReliabilityOverview, IncidentItem, SloDefinition } from '@repo/schemas';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function ReliabilityPage() {
  const [data, setData] = useState<ReliabilityOverview | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isDeclaring, setIsDeclaring] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newScope, setNewScope] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadReliability = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE}/api/reliability/overview`);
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

    void loadReliability();

    return () => {
      cancelled = true;
    };
  }, []);

  const refreshReliability = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/reliability/overview`);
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

  const handleDeclareIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newScope.trim()) return;

    try {
      setIsDeclaring(true);
      const res = await fetch(`${API_BASE}/api/reliability/incidents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          severity: 'SEV_2',
          impactScope: newScope,
          commander: 'Incident Commander',
        }),
      });
      if (!res.ok) throw new Error('Failed to declare incident');
      setNewTitle('');
      setNewScope('');
      await refreshReliability();
    } catch (err) {
      console.error(err);
    } finally {
      setIsDeclaring(false);
    }
  };

  const handleResolveIncident = async (id: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/reliability/incidents/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'RESOLVED',
          message: 'Incident marked as resolved by commander',
          rootCause: 'Mitigation applied and SLI telemetry stabilized',
        }),
      });
      if (!res.ok) throw new Error('Failed to resolve incident');
      await refreshReliability();
    } catch (err) {
      console.error(err);
    }
  };

  const slos = data?.slos ?? [];
  const activeIncidents = data?.activeIncidents ?? [];
  const resolvedIncidents = data?.recentResolvedIncidents ?? [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
              SRE & Incident Commander
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            Reliability & Incident Management
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Service Level Objectives (SLOs), Error Budget Burn, and Automated Incident Response
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={refreshReliability}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition flex items-center gap-2"
          >
            <span>🔄</span> {loading ? 'Refreshing...' : 'Refresh SRE Status'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          Failed to load reliability telemetry: {error}
        </div>
      )}

      {/* SRE KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Platform Availability (30d)</span>
          <div className="text-2xl font-extrabold text-emerald-400">
            {data ? `${data.overallAvailability}%` : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Global Target: {'>'} 99.90%</span>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Mean Time to Restore (MTTR)</span>
          <div className="text-2xl font-extrabold text-sky-400">
            {data ? `${data.mttrMinutes} min` : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Industry Benchmark: {'<'} 30 min
          </span>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Active Incidents</span>
          <div
            className={`text-2xl font-extrabold ${activeIncidents.length > 0 ? 'text-rose-400' : 'text-emerald-400'}`}
          >
            {data ? data.activeIncidentsCount : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            {activeIncidents.length > 0 ? 'Incident triage in progress' : 'All services nominal'}
          </span>
        </div>
      </div>

      {/* SLO & Error Budgets */}
      <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80">
          <h2 className="font-semibold text-slate-200 text-sm">
            Service Level Objectives & Error Budgets
          </h2>
        </div>
        <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {slos.map((slo: SloDefinition) => (
            <div
              key={slo.id}
              className="p-4 rounded-lg bg-slate-950/70 border border-slate-800/80 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-white text-xs">{slo.name}</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    slo.status === 'HEALTHY'
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                  }`}
                >
                  {slo.status}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-400">SLI: {slo.currentSli}%</span>
                <span className="text-slate-400">Target: {slo.metricTarget}%</span>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500">Error Budget Remaining</span>
                  <span className="font-mono text-slate-300">{slo.errorBudgetRemaining}%</span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${slo.errorBudgetRemaining > 50 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                    style={{ width: `${Math.min(100, slo.errorBudgetRemaining)}%` }}
                  />
                </div>
              </div>
              <div className="text-[10px] text-slate-500">Burn Rate: {slo.burnRate}x baseline</div>
            </div>
          ))}
        </div>
      </div>

      {/* Declare Incident Form */}
      <div className="p-5 rounded-xl bg-slate-900/70 border border-slate-800/80">
        <h2 className="font-semibold text-white text-sm mb-3">Declare New Incident</h2>
        <form onSubmit={handleDeclareIncident} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Incident Title (e.g. Upstream Latency Degradation)"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
          />
          <input
            type="text"
            placeholder="Impact Scope (e.g. AI Gateway US-East)"
            value={newScope}
            onChange={(e) => setNewScope(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
          />
          <button
            type="submit"
            disabled={isDeclaring}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition"
          >
            {isDeclaring ? 'Declaring...' : '🚨 Declare Incident'}
          </button>
        </form>
      </div>

      {/* Incidents Table */}
      <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <h2 className="font-semibold text-slate-200 text-sm">Incident Command Log</h2>
          <span className="text-xs text-slate-400">
            {activeIncidents.length} Active / {resolvedIncidents.length} Resolved
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/60 text-slate-400 uppercase font-mono text-[10px] tracking-wider border-b border-slate-800/80">
              <tr>
                <th className="py-3 px-4">Incident #</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Impact Scope</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {[...activeIncidents, ...resolvedIncidents].map((inc: IncidentItem) => (
                <tr key={inc.id} className="hover:bg-slate-800/30 transition">
                  <td className="py-3 px-4 font-mono font-semibold text-white">
                    {inc.incidentNumber}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-200">{inc.title}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                      {inc.severity}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        inc.status === 'RESOLVED'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {inc.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-400">{inc.impactScope}</td>
                  <td className="py-3 px-4">
                    {inc.status !== 'RESOLVED' && (
                      <button
                        type="button"
                        onClick={() => handleResolveIncident(inc.id)}
                        className="text-emerald-400 hover:text-emerald-300 font-semibold"
                      >
                        Resolve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
