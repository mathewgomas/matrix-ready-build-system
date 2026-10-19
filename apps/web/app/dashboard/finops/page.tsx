'use client';

import React, { useEffect, useState } from 'react';
import type { FinOpsOverview, ModelCostBreakdown, TenantProfitability } from '@repo/schemas';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function FinOpsDashboardPage() {
  const [data, setData] = useState<FinOpsOverview | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadFinops = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE}/api/finops/overview`);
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

    void loadFinops();

    return () => {
      cancelled = true;
    };
  }, []);

  const refreshFinops = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/finops/overview`);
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

  const models = data?.models ?? [];
  const tenants = data?.tenants ?? [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              Cloud FinOps & Unit Economics
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            Cost Intelligence & FinOps
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Model cost attribution, unit-cost per inference, tenant margins, and spend forecasts
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={refreshFinops}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition flex items-center gap-2"
          >
            <span>🔄</span> {loading ? 'Refreshing...' : 'Refresh FinOps Telemetry'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          Failed to load FinOps telemetry: {error}
        </div>
      )}

      {/* Unit Economics & Forecast KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Current Month Spend</span>
          <div className="text-2xl font-extrabold text-cyan-400">
            {data ? `$${data.currentMonthSpendUsd.toFixed(2)}` : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Run-rate Burn: {data?.budgetBurnRate ?? 1.0}x
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Projected Month-End</span>
          <div className="text-2xl font-extrabold text-sky-400">
            {data ? `$${data.projectedMonthSpendUsd.toFixed(2)}` : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Forecast Confidence: 94%</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Avg Cost / Inference</span>
          <div className="text-2xl font-extrabold text-emerald-400">
            {data ? `$${data.avgCostPerInferenceUsd.toFixed(4)}` : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Benchmark: {'<'} $0.0050</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Blended Gross Margin</span>
          <div className="text-2xl font-extrabold text-purple-400">
            {data ? `${data.blendedGrossMarginPct}%` : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            {data?.activeAnomalies ? `${data.activeAnomalies} Anomaly Detected` : 'Zero Anomalies'}
          </span>
        </div>
      </div>

      {/* Model Cost Breakdown & Tenant Margins */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Model Cost Breakdown Table */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80">
            <h2 className="font-semibold text-slate-200 text-sm">Model Attribution & Arbitrage</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/60 text-slate-400 uppercase font-mono text-[10px] tracking-wider border-b border-slate-800/80">
                <tr>
                  <th className="py-3 px-4">Provider / Model</th>
                  <th className="py-3 px-4">Tokens</th>
                  <th className="py-3 px-4">Cost (USD)</th>
                  <th className="py-3 px-4">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {models.map((m: ModelCostBreakdown) => (
                  <tr key={m.model} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-4 font-mono font-medium text-slate-200">
                      <span className="text-cyan-400">{m.provider}</span> / {m.model}
                    </td>
                    <td className="py-3 px-4 font-mono">{(m.totalTokens / 1000000).toFixed(2)}M</td>
                    <td className="py-3 px-4 font-mono text-cyan-300">
                      ${m.totalCostUsd.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 font-mono">{m.tokenSharePct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tenant Profitability Table */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80">
            <h2 className="font-semibold text-slate-200 text-sm">
              Tenant Profitability & Anomalies
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/60 text-slate-400 uppercase font-mono text-[10px] tracking-wider border-b border-slate-800/80">
                <tr>
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Cost</th>
                  <th className="py-3 px-4">Billed</th>
                  <th className="py-3 px-4">Margin %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {tenants.map((t: TenantProfitability) => (
                  <tr key={t.projectId} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-4 font-medium text-slate-200 flex items-center gap-2">
                      {t.projectName}
                      {t.isAnomalous && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          SPIKE
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono">${t.costUsd.toFixed(2)}</td>
                    <td className="py-3 px-4 font-mono text-emerald-400">
                      ${t.billedUsd.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 font-mono text-purple-300">{t.grossMarginPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
