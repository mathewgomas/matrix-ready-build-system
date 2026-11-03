'use client';

import React, { useEffect, useState } from 'react';
import type { AiQualitySummary } from '@repo/schemas';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function AiQualityPage() {
  const [data, setData] = useState<AiQualitySummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refreshSummary = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/ai/quality/summary`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} failed to fetch summary`);
      }
      const json: AiQualitySummary = await res.json();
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

    async function loadSummary() {
      try {
        setLoading(true);

        const res = await fetch(`${API_BASE}/api/ai/quality/summary`);

        if (!res.ok) {
          throw new Error(`HTTP ${res.status} failed to fetch summary`);
        }

        const json: AiQualitySummary = await res.json();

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
    }

    void loadSummary();

    return () => {
      cancelled = true;
    };
  }, []);

  const simulateInference = async () => {
    try {
      setIsSimulating(true);
      const models = ['gpt-4o', 'claude-3-5-sonnet', 'gemini-1.5-pro', 'llama-3-70b'];
      const randomModel = models[Math.floor(Math.random() * models.length)] ?? 'gpt-4o';
      const promptTokens = Math.floor(Math.random() * 600) + 100;
      const completionTokens = Math.floor(Math.random() * 300) + 40;
      const latencyMs = Math.floor(Math.random() * 400) + 200;
      const grounding = Number((0.85 + Math.random() * 0.15).toFixed(2));
      const hallucination = Number((Math.random() * 0.1).toFixed(2));

      await fetch(`${API_BASE}/api/ai/trace`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: randomModel,
          promptTokens,
          completionTokens,
          latencyMs,
          ttftMs: Math.floor(latencyMs * 0.35),
          evaluations: {
            groundingScore: grounding,
            hallucinationScore: hallucination,
          },
        }),
      });

      await refreshSummary();
    } catch (err: unknown) {
      console.error('Failed to trigger trace simulation:', err);
    } finally {
      setIsSimulating(false);
    }
  };

  const metrics = data?.metrics;
  const traces = data?.recentTraces ?? [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              AI Observability & Evals
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            AI Quality & Model Telemetry
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Automated grounding verification, hallucination drift, and token latency monitoring
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={refreshSummary}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition flex items-center gap-2"
          >
            <span>🔄</span> {loading ? 'Refreshing...' : 'Refresh Telemetry'}
          </button>
          <button
            type="button"
            onClick={simulateInference}
            disabled={isSimulating}
            className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-sm flex items-center gap-2"
          >
            <span>⚡</span> {isSimulating ? 'Sending Trace...' : 'Simulate Inference'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          Failed to load live AI metrics: {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Grounding Accuracy</span>
          <div className="text-2xl font-extrabold text-emerald-400">
            {metrics ? `${metrics.groundingAccuracy}%` : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Target: {'>'} 95.0%</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Hallucination Rate</span>
          <div className="text-2xl font-extrabold text-amber-400">
            {metrics ? `${metrics.hallucinationRate}%` : '---'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Target: {'<'} 5.0%</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Avg Latency / TTFT</span>
          <div className="text-2xl font-extrabold text-sky-400">
            {metrics ? `${metrics.averageLatencyMs}ms` : '---'}
            <span className="text-xs font-normal text-slate-400 ml-1.5">
              ({metrics?.averageTtftMs ?? 0}ms TTFT)
            </span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            p95: {metrics ? `${metrics.p95LatencyMs}ms` : '---'}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Total Inferences & Cost</span>
          <div className="text-2xl font-extrabold text-purple-400">
            {metrics ? metrics.totalInferences : '---'}
            <span className="text-xs font-normal text-slate-400 ml-1.5">
              (${metrics?.totalCostUsd.toFixed(3) ?? '0.00'})
            </span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Error Rate: {metrics ? `${metrics.errorRate}%` : '0%'}
          </span>
        </div>
      </div>

      {/* Traces Table */}
      <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <h2 className="font-semibold text-slate-200 text-sm">
            Recent Inference & Evaluation Traces
          </h2>
          <span className="text-xs text-slate-400">Showing last {traces.length} traces</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/60 text-slate-400 uppercase font-mono text-[10px] tracking-wider border-b border-slate-800/80">
              <tr>
                <th className="py-3 px-4">Model</th>
                <th className="py-3 px-4">Tokens (In / Out)</th>
                <th className="py-3 px-4">Latency</th>
                <th className="py-3 px-4">Cost (USD)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Eval Score</th>
                <th className="py-3 px-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {traces.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-500">
                    No inference traces found. Click {'"'}Simulate Inference{'"'} to generate
                    telemetry.
                  </td>
                </tr>
              ) : (
                traces.map((trace: (typeof traces)[number]) => (
                  <tr key={trace.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-4 font-medium text-slate-200">{trace.model}</td>
                    <td className="py-3 px-4">
                      {trace.promptTokens} <span className="text-slate-500">/</span>{' '}
                      {trace.completionTokens}
                    </td>
                    <td className="py-3 px-4 font-mono">{trace.latencyMs}ms</td>
                    <td className="py-3 px-4 font-mono">${trace.costUsd.toFixed(5)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          trace.status === 'SUCCESS'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {trace.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {trace.overallScore !== undefined ? (
                        <span
                          className={`font-semibold ${
                            trace.overallScore >= 0.8
                              ? 'text-emerald-400'
                              : trace.overallScore >= 0.6
                                ? 'text-amber-400'
                                : 'text-rose-400'
                          }`}
                        >
                          {(trace.overallScore * 100).toFixed(0)}%
                        </span>
                      ) : (
                        <span className="text-slate-500">N/A</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      {new Date(trace.createdAt).toLocaleTimeString()}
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
