'use client';

import React from 'react';
import Link from 'next/link';
import { useCICDTelemetry } from '@/lib/useCICDTelemetry';
import { Sparkline } from '../components/Sparkline';

export default function ReleasesPage() {
  const { data, historyRisk, isLoading, refetch } = useCICDTelemetry({ intervalMs: 3000 });

  const getRiskBadge = (tier: string, score: number) => {
    if (tier === 'CRITICAL' || tier === 'HIGH') {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-rose-950/60 border border-rose-800/80 px-2 py-0.5 text-xs text-rose-300 font-medium">
          ⚠ {tier} ({score})
        </span>
      );
    }
    if (tier === 'MODERATE') {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-amber-950/60 border border-amber-800/80 px-2 py-0.5 text-xs text-amber-300 font-medium">
          ● {tier} ({score})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded bg-emerald-950/60 border border-emerald-800/80 px-2 py-0.5 text-xs text-emerald-300 font-medium">
        ✓ LOW ({score})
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
              <span className="text-cyan-400">Sprint 3 • Shift-Left & Release Governance</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>🛡️</span> CI/CD & Deployment Risk Engine
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              className="rounded-md bg-neutral-900 border border-neutral-800 px-3 py-1.5 text-xs text-neutral-300 hover:bg-neutral-800 transition"
            >
              Refresh Pipelines
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-cyan-950/40 border border-cyan-800/60 px-3 py-1.5 text-xs text-cyan-300">
              <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
              Live Pipeline Webhook Listener
            </span>
          </div>
        </div>

        {/* Top Shift-Left KPI Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Build Success Rate */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-neutral-400">Build Success Rate</h3>
              <span className="text-xs font-semibold text-emerald-400">Target &ge; 95%</span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tracking-tight">
              {isLoading && !data ? '--' : `${data?.metrics.buildSuccessRate}%`}
            </p>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>MTTB: {data?.metrics.meanTimeToBuildMinutes ?? '--'} min</span>
              <span>Trunk/Main</span>
            </div>
          </div>

          {/* Card 2: Deployment Risk Score */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-neutral-400">Deployment Risk Score</h3>
                <span className="text-xs font-semibold text-cyan-400">Pre-Flight Gate</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-2xl font-semibold text-white tracking-tight">
                  {isLoading && !data ? '--' : `${data?.metrics.avgDeploymentRiskScore} / 100`}
                </p>
                <Sparkline
                  data={historyRisk}
                  gradientId="riskGradient"
                  color="#06B6D4"
                  width={90}
                  height={30}
                />
              </div>
            </div>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Target: {'<'} 35</span>
              <span>Weighted Multi-Factor</span>
            </div>
          </div>

          {/* Card 3: Test Flakiness Index */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-neutral-400">Test Flakiness Index</h3>
              <span
                className={`text-xs font-semibold ${
                  (data?.metrics.flakinessIndex ?? 0) > 2 ? 'text-amber-400' : 'text-emerald-400'
                }`}
              >
                Target {'<'} 2.0%
              </span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tracking-tight">
              {isLoading && !data ? '--' : `${data?.metrics.flakinessIndex}%`}
            </p>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Non-Deterministic Runs</span>
              <span>Quarantine Active</span>
            </div>
          </div>

          {/* Card 4: Code Coverage */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-neutral-400">Code Coverage</h3>
              <span className="text-xs font-semibold text-emerald-400">Monorepo Baseline</span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tracking-tight">
              {isLoading && !data ? '--' : `${data?.metrics.codeCoveragePercentage}%`}
            </p>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Target: &ge; 80%</span>
              <span>Total Builds: {data?.metrics.totalPipelinesMonitored ?? 0}</span>
            </div>
          </div>
        </div>

        {/* Live Build Runs & Flaky Test Quarantine */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Pipeline Feed */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-6 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">Recent Pipeline Executions</h2>
              <span className="text-xs text-neutral-500">Auto-evaluating deployment gates</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-800 text-neutral-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="pb-3">Commit</th>
                    <th className="pb-3">Branch / Author</th>
                    <th className="pb-3">Diff</th>
                    <th className="pb-3">Coverage Δ</th>
                    <th className="pb-3">Risk Assessment</th>
                    <th className="pb-3">Pipeline Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60">
                  {data?.recentBuilds.map((b) => (
                    <tr key={b.id} className="hover:bg-neutral-800/30 transition">
                      <td className="py-3 font-mono text-cyan-400">#{b.commitHash}</td>
                      <td className="py-3">
                        <div className="font-medium text-neutral-200">{b.branch}</div>
                        <div className="text-[11px] text-neutral-500">{b.author}</div>
                      </td>
                      <td className="py-3 font-mono text-neutral-300">+{b.linesChanged} loc</td>
                      <td className="py-3 font-mono">
                        <span
                          className={b.coverageDelta < 0 ? 'text-rose-400' : 'text-emerald-400'}
                        >
                          {b.coverageDelta > 0 ? `+${b.coverageDelta}%` : `${b.coverageDelta}%`}
                        </span>
                      </td>
                      <td className="py-3">{getRiskBadge(b.riskTier, b.deploymentRiskScore)}</td>
                      <td className="py-3">
                        {b.status === 'success' ? (
                          <span className="text-emerald-400 font-medium">
                            ✓ Passed ({b.durationSeconds}s)
                          </span>
                        ) : (
                          <span className="text-rose-400 font-medium">
                            ✗ Failed ({b.failedTests} tests)
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Flaky Test Quarantine Table */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-white">Quarantined Flaky Tests</h2>
                <span className="rounded bg-amber-950/60 border border-amber-800/80 px-2 py-0.5 text-[10px] text-amber-300">
                  Auto-Flagged
                </span>
              </div>

              <div className="space-y-3">
                {data?.flakyTests.map((flk) => (
                  <div
                    key={flk.testId}
                    className="rounded-lg border border-neutral-800/80 bg-neutral-950/40 p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-amber-400 font-semibold">{flk.testId}</span>
                      <span className="text-rose-400 font-medium">
                        {flk.failureRate}% Fail Rate
                      </span>
                    </div>
                    <p
                      className="font-mono text-[11px] text-neutral-300 truncate"
                      title={flk.testFile}
                    >
                      {flk.testFile}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-neutral-500 pt-1">
                      <span>Suite: {flk.suite}</span>
                      <span>{flk.lastFlakedAt}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 border-t border-neutral-800/80 pt-3 text-[11px] text-neutral-500">
              Quarantined tests do not fail staging builds until retried 3 times.
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
