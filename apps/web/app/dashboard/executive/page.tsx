'use client';

import React from 'react';
import Link from 'next/link';
import { useExecutiveTelemetry } from '@/lib/useExecutiveTelemetry';
import { Sparkline } from '../components/Sparkline';

export default function ExecutiveDashboardPage() {
  const { data, historyEqi, isLoading, refetch } = useExecutiveTelemetry({ intervalMs: 3000 });

  const getBurnStateBadge = (state: string) => {
    if (state === 'RAPID_BURNDOWN') {
      return (
        <span className="rounded bg-rose-950/70 border border-rose-800 px-2 py-0.5 text-[11px] font-bold text-rose-300">
          🔥 Rapid Burn ({data?.slo.burnRateFactor}x)
        </span>
      );
    }
    if (state === 'ELEVATED') {
      return (
        <span className="rounded bg-amber-950/70 border border-amber-800 px-2 py-0.5 text-[11px] font-bold text-amber-300">
          ⚡ Elevated ({data?.slo.burnRateFactor}x)
        </span>
      );
    }
    return (
      <span className="rounded bg-emerald-950/70 border border-emerald-800 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
        ✓ Sustainable ({data?.slo.burnRateFactor}x)
      </span>
    );
  };

  return (
    <main className="min-h-screen bg-neutral-950 px-6 py-8 text-neutral-100">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Navigation & Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-neutral-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-neutral-400 mb-1">
              <Link href="/dashboard" className="hover:text-neutral-200 transition">
                Platform Dashboard
              </Link>
              <span>/</span>
              <span className="text-purple-400">
                Sprint 5 • Strategic Intelligence & Executive EQI
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>🏛️</span> Executive Quality Index & SLA Governance
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              className="rounded-md bg-neutral-900 border border-neutral-800 px-3 py-1.5 text-xs text-neutral-300 hover:bg-neutral-800 transition"
            >
              Recalculate Models
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-purple-950/40 border border-purple-800/60 px-3 py-1.5 text-xs text-purple-300">
              <span className="h-2 w-2 rounded-full bg-purple-400 animate-pulse" />
              SLO Real-Time Engine
            </span>
          </div>
        </div>

        {/* Top Executive KPI Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Executive Quality Index (EQI) */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-neutral-400">Executive Quality Index</h3>
                <span className="text-xs font-semibold text-purple-400">
                  {data?.eqi.grade ?? '--'}
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-2xl font-semibold text-white tracking-tight">
                  {isLoading && !data ? '--' : `${data?.eqi.score} / 100`}
                </p>
                <Sparkline
                  data={historyEqi}
                  gradientId="eqiGradient"
                  color="#A855F7"
                  width={90}
                  height={30}
                />
              </div>
            </div>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Target: &ge; 90.0</span>
              <span>Weighted 5-Pillar Score</span>
            </div>
          </div>

          {/* Card 2: SLA Attainment & Commitment */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-neutral-400">SLA Attainment</h3>
              <span className="text-xs font-semibold text-emerald-400">
                Commit: {data?.slo.targetSla ?? 99.9}%
              </span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-emerald-400 tracking-tight">
              {isLoading && !data ? '--' : `${data?.slo.currentAttainment}%`}
            </p>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Status: In Compliance</span>
              <span>30-Day Window</span>
            </div>
          </div>

          {/* Card 3: Error Budget Burndown */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-neutral-400">Error Budget Remaining</h3>
              {data && getBurnStateBadge(data.slo.burnState)}
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tracking-tight">
              {isLoading && !data ? '--' : `${data?.slo.budgetRemainingMinutes} min`}
            </p>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Used: {data?.slo.budgetConsumedPercent ?? 0}%</span>
              <span>Total: {data?.slo.totalBudgetMinutes ?? 43.2}m</span>
            </div>
          </div>

          {/* Card 4: Predictive Anomaly Risk */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-neutral-400">Predictive Anomaly Risk</h3>
              <span className="text-xs font-semibold text-cyan-400">Forward Drift</span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tracking-tight">
              {isLoading && !data ? '--' : `${data?.predictions.anomalyRiskIndex}%`}
            </p>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Model Confidence: 94%</span>
              <span>24h Forecast</span>
            </div>
          </div>
        </div>

        {/* Pillars Breakdown & Anomaly Forecasting Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pillar Weight Breakdown */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">EQI Strategic Pillar Attainment</h2>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs text-neutral-300 mb-1">
                  <span>Platform Availability (Weight: 30%)</span>
                  <span className="font-mono">{data?.eqi.pillars.availability ?? 0} / 100</span>
                </div>
                <div className="w-full bg-neutral-800 rounded-full h-2">
                  <div
                    className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${data?.eqi.pillars.availability ?? 0}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-neutral-300 mb-1">
                  <span>Latency & Performance Apdex (Weight: 25%)</span>
                  <span className="font-mono">{data?.eqi.pillars.performance ?? 0} / 100</span>
                </div>
                <div className="w-full bg-neutral-800 rounded-full h-2">
                  <div
                    className="bg-indigo-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${data?.eqi.pillars.performance ?? 0}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-neutral-300 mb-1">
                  <span>Release Safety & Gate Governance (Weight: 20%)</span>
                  <span className="font-mono">{data?.eqi.pillars.releaseSafety ?? 0} / 100</span>
                </div>
                <div className="w-full bg-neutral-800 rounded-full h-2">
                  <div
                    className="bg-cyan-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${data?.eqi.pillars.releaseSafety ?? 0}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-neutral-300 mb-1">
                  <span>Incident MTTR & Defect Quality (Weight: 15%)</span>
                  <span className="font-mono">
                    {data?.eqi.pillars.operationalRemediation ?? 0} / 100
                  </span>
                </div>
                <div className="w-full bg-neutral-800 rounded-full h-2">
                  <div
                    className="bg-amber-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${data?.eqi.pillars.operationalRemediation ?? 0}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-neutral-300 mb-1">
                  <span>AI Reliability & Guardrails (Weight: 10%)</span>
                  <span className="font-mono">{data?.eqi.pillars.aiReliability ?? 0} / 100</span>
                </div>
                <div className="w-full bg-neutral-800 rounded-full h-2">
                  <div
                    className="bg-purple-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${data?.eqi.pillars.aiReliability ?? 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Predictive Anomaly & Drift Forecast */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">
              Predictive Latency Drift Forecast (24h)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-800 text-neutral-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="pb-3">Horizon</th>
                    <th className="pb-3">Projected p95 Latency</th>
                    <th className="pb-3">SLO Breach Probability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60">
                  {data?.predictions.driftForecast.map((drift) => (
                    <tr key={drift.hour} className="hover:bg-neutral-800/30 transition">
                      <td className="py-2.5 font-mono text-cyan-400">{drift.hour}</td>
                      <td className="py-2.5 font-mono text-neutral-200">
                        {drift.projectedP95Ms} ms
                      </td>
                      <td className="py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold text-[10px] ${
                            drift.riskOfBreachPercent > 40
                              ? 'bg-rose-950 text-rose-300 border border-rose-800'
                              : drift.riskOfBreachPercent > 20
                                ? 'bg-amber-950 text-amber-300 border border-amber-800'
                                : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          }`}
                        >
                          {drift.riskOfBreachPercent}% Probability
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* AI Strategic Insights */}
            <div className="mt-4 space-y-2 pt-2 border-t border-neutral-800/80">
              {data?.predictions.proactiveInsights.map((insight) => (
                <div
                  key={insight.id}
                  className="rounded-lg bg-neutral-950/60 border border-neutral-800/80 p-3 text-xs text-neutral-300 flex items-start gap-2"
                >
                  <span>{insight.type === 'WARNING' ? '⚠️' : '💡'}</span>
                  <span>{insight.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
