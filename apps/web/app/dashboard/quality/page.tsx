'use client';

import React from 'react';
import Link from 'next/link';
import { useAITelemetry } from '@/lib/useAITelemetry';
import { Sparkline } from '../components/Sparkline';

export default function AIQualityPage() {
  const { data, historyTtft, isLoading, refetch } = useAITelemetry({ intervalMs: 3000 });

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
              <span className="text-indigo-400">Sprint 2 • AI Quality & Latency</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>🧠</span> AI Quality & Token Observability
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              className="rounded-md bg-neutral-900 border border-neutral-800 px-3 py-1.5 text-xs text-neutral-300 hover:bg-neutral-800 transition"
            >
              Refresh Feed
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-950/40 border border-indigo-800/60 px-3 py-1.5 text-xs text-indigo-300">
              <span className="h-2 w-2 rounded-full bg-indigo-400 animate-pulse" />
              Live Inference Stream
            </span>
          </div>
        </div>

        {/* Top AI KPI Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: TTFT Latency */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-neutral-400">Time to First Token (TTFT)</h3>
                <span className="text-xs font-semibold text-indigo-400">
                  Avg: {data?.metrics.avgTtftMs ?? '--'} ms
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-2xl font-semibold text-white tracking-tight">
                  {isLoading && !data ? '--' : `${data?.metrics.p95TtftMs} ms`}
                  <span className="text-xs text-neutral-500 font-normal ml-1">(p95)</span>
                </p>
                <Sparkline
                  data={historyTtft}
                  gradientId="ttftGradient"
                  color="#818CF8"
                  width={90}
                  height={30}
                />
              </div>
            </div>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Target: {'<'} 400 ms</span>
              <span>Throughput: {data?.metrics.avgThroughputTps ?? 0} tps</span>
            </div>
          </div>

          {/* Card 2: Guardrail Trip Rate */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-neutral-400">Guardrail Trip Rate</h3>
              <span
                className={`text-xs font-semibold ${
                  (data?.metrics.guardrailTripRate ?? 0) > 2.5
                    ? 'text-rose-400'
                    : 'text-emerald-400'
                }`}
              >
                Target {'<'} 2.0%
              </span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tracking-tight">
              {isLoading && !data ? '--' : `${data?.metrics.guardrailTripRate}%`}
            </p>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Security & PII Filters</span>
              <span>Status: Active</span>
            </div>
          </div>

          {/* Card 3: Hallucination Rate */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-neutral-400">Hallucination Index</h3>
              <span className="text-xs font-semibold text-amber-400">Evaluator Flagged</span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tracking-tight">
              {isLoading && !data ? '--' : `${data?.metrics.hallucinationRate}%`}
            </p>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Target: {'<'} 3.0%</span>
              <span>Fallback Rate: {data?.metrics.fallbackRate ?? 0}%</span>
            </div>
          </div>

          {/* Card 4: Token Consumption & Cost */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-neutral-400">Estimated Cost</h3>
              <span className="text-xs font-mono text-neutral-300">
                {(data?.metrics.totalTokensBurned ?? 0).toLocaleString()} toks
              </span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-emerald-400 tracking-tight">
              ${data?.metrics.totalCostUsd.toFixed(4) ?? '0.0000'}
            </p>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Total Inferences: {data?.metrics.totalInferences ?? 0}</span>
              <span>Multi-Model Blend</span>
            </div>
          </div>
        </div>

        {/* Live Inference Feed Table */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-6 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Live Inference Traces</h2>
            <span className="text-xs text-neutral-500">Auto-updating telemetry stream</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-800 text-neutral-400 uppercase tracking-wider bg-neutral-950/40">
                <tr>
                  <th className="py-3 px-4">Trace ID</th>
                  <th className="py-3 px-4">Model</th>
                  <th className="py-3 px-4">TTFT</th>
                  <th className="py-3 px-4">Tokens (Prompt/Comp)</th>
                  <th className="py-3 px-4">Speed</th>
                  <th className="py-3 px-4">Cost</th>
                  <th className="py-3 px-4">Status / Guardrails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {data?.recentTraces.map((trace) => (
                  <tr key={trace.id} className="hover:bg-neutral-800/30 transition">
                    <td className="py-3 px-4 font-mono text-neutral-400">{trace.id}</td>
                    <td className="py-3 px-4 font-medium text-neutral-200">{trace.model}</td>
                    <td className="py-3 px-4">
                      <span
                        className={
                          trace.timeToFirstTokenMs > 400
                            ? 'text-amber-400 font-semibold'
                            : 'text-neutral-300'
                        }
                      >
                        {trace.timeToFirstTokenMs} ms
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-neutral-400">
                      {trace.promptTokens} / {trace.completionTokens} ({trace.totalTokens})
                    </td>
                    <td className="py-3 px-4 text-neutral-300">{trace.tokensPerSecond} tps</td>
                    <td className="py-3 px-4 text-emerald-400 font-mono">
                      ${trace.costUsd.toFixed(5)}
                    </td>
                    <td className="py-3 px-4">
                      {trace.status === 'guardrail_blocked' ? (
                        <span className="inline-flex items-center gap-1 rounded bg-rose-950/60 border border-rose-800/80 px-2 py-0.5 text-[11px] text-rose-300">
                          Blocked: {trace.guardrailReason}
                        </span>
                      ) : trace.hallucinationFlagged ? (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-950/60 border border-amber-800/80 px-2 py-0.5 text-[11px] text-amber-300">
                          Hallucination Flag
                        </span>
                      ) : trace.fallbackTriggered ? (
                        <span className="inline-flex items-center gap-1 rounded bg-indigo-950/60 border border-indigo-800/80 px-2 py-0.5 text-[11px] text-indigo-300">
                          Fallback Route
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          Success
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
