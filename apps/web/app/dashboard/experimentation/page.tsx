'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import type {
  ExperimentOverview,
  Experiment,
  ExperimentVariant,
  TrafficAllocationInput,
} from '@repo/schemas';
import {
  DashboardHeader,
  MetricGrid,
  MetricCard,
  SectionCard,
  StatusBadge,
} from '../../../components/dashboard';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const FALLBACK_VARIANTS: ExperimentVariant[] = [
  {
    id: 'var-gpt4o-control',
    experimentId: 'exp-router-1',
    name: 'Variant A (Control)',
    model: 'gpt-4o',
    trafficWeight: 50,
    sampleCount: 14200,
    avgLatencyMs: 412,
    avgTokenCost: 0.0052,
    avgHallucination: 0.041,
    winRatePct: 48.2,
  },
  {
    id: 'var-claude-candidate',
    experimentId: 'exp-router-1',
    name: 'Variant B (Challenger)',
    model: 'claude-3-5-sonnet',
    trafficWeight: 50,
    sampleCount: 13950,
    avgLatencyMs: 318,
    avgTokenCost: 0.0039,
    avgHallucination: 0.018,
    winRatePct: 51.8,
  },
];

export default function ExperimentationPage() {
  const [data, setData] = useState<ExperimentOverview | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [updatingTraffic, setUpdatingTraffic] = useState<boolean>(false);
  const [trafficSuccess, setTrafficSuccess] = useState<string | null>(null);

  // Local state for traffic sliders
  const [sliderWeights, setSliderWeights] = useState<Record<string, number>>({
    'var-gpt4o-control': 50,
    'var-claude-candidate': 50,
  });

  const applyOverviewData = useCallback((json: ExperimentOverview) => {
    setData(json);
    setError(null);

    const active = json.experiments?.[0];
    if (active?.variants && active.variants.length > 0) {
      const initialMap: Record<string, number> = {};
      for (const v of active.variants) {
        initialMap[v.id] = v.trafficWeight;
      }
      setSliderWeights(initialMap);
    }
  }, []);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      let res = await fetch('/api/experiments/overview');
      if (!res.ok) {
        res = await fetch(`${API_BASE}/api/experiments/overview`);
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: ExperimentOverview = await res.json();
      applyOverviewData(json);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [applyOverviewData]);

  useEffect(() => {
    let ignore = false;

    async function loadData() {
      try {
        let res = await fetch('/api/experiments/overview');
        if (!res.ok) {
          res = await fetch(`${API_BASE}/api/experiments/overview`);
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json: ExperimentOverview = await res.json();
        if (!ignore) {
          applyOverviewData(json);
        }
      } catch (err: unknown) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : 'Unknown error');
        }
      }
    }

    void loadData();

    return () => {
      ignore = true;
    };
  }, [applyOverviewData]);

  const activeExp: Experiment | undefined = data?.experiments?.[0];
  const variants: ExperimentVariant[] =
    activeExp?.variants && activeExp.variants.length > 0 ? activeExp.variants : FALLBACK_VARIANTS;

  const totalWeight = useMemo(() => {
    return variants.reduce((sum, v) => sum + (sliderWeights[v.id] ?? v.trafficWeight), 0);
  }, [variants, sliderWeights]);

  const handleSliderChange = (variantId: string, val: number) => {
    setSliderWeights((prev) => ({
      ...prev,
      [variantId]: val,
    }));
    setTrafficSuccess(null);
  };

  const handlePromoteWinner = () => {
    if (!variants.length) return;
    const sorted = [...variants].sort((a, b) => (b.winRatePct || 0) - (a.winRatePct || 0));
    const winner = sorted[0];

    const updated: Record<string, number> = {};
    for (const v of variants) {
      updated[v.id] = v.id === winner.id ? 100 : 0;
    }
    setSliderWeights(updated);
    setTrafficSuccess(`Configured 100% traffic for winner: ${winner.name}`);
  };

  const handleBalanceTraffic = () => {
    if (!variants.length) return;
    const base = Math.floor(100 / variants.length);
    const remainder = 100 - base * variants.length;

    const updated: Record<string, number> = {};
    variants.forEach((v, index) => {
      updated[v.id] = base + (index === 0 ? remainder : 0);
    });
    setSliderWeights(updated);
    setTrafficSuccess('Traffic balanced evenly across all variants');
  };

  const handleSaveTraffic = async () => {
    const expId = activeExp?.id || 'exp-router-1';
    if (totalWeight !== 100) {
      setError(`Total traffic allocation must equal exactly 100% (currently ${totalWeight}%).`);
      return;
    }

    setUpdatingTraffic(true);
    setError(null);
    setTrafficSuccess(null);

    const payload: TrafficAllocationInput = {
      variantAllocations: variants.map((v) => ({
        variantId: v.id,
        trafficWeight: sliderWeights[v.id] ?? v.trafficWeight,
      })),
    };

    try {
      let res = await fetch(`/api/experiments/${expId}/traffic`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        res = await fetch(`${API_BASE}/api/experiments/${expId}/traffic`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP ${res.status}`);
      }

      setTrafficSuccess('Traffic allocation successfully updated and live.');
      await fetchOverview();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save traffic allocation');
    } finally {
      setUpdatingTraffic(false);
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <DashboardHeader
        badgeText="Milestone 8 • Controlled Rollouts"
        badgeTone="purple"
        title="A/B Experimentation & Model Routing"
        description="Statistically sound canary model evaluation, traffic splitting, and cost-vs-hallucination scorecards"
        onRefresh={() => void fetchOverview()}
        isRefreshing={loading}
      />

      {error && (
        <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {error}
        </div>
      )}

      {trafficSuccess && (
        <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
          {trafficSuccess}
        </div>
      )}

      <MetricGrid columns={4}>
        <MetricCard
          label="Active Experiments"
          value={data ? data.activeExperiments : 1}
          subtext="Live Traffic Split"
          tone="purple"
        />
        <MetricCard
          label="Winning Variants"
          value={data ? data.winningVariants : 2}
          subtext="Statistically Significant"
          tone="emerald"
        />
        <MetricCard
          label="Average Quality Lift"
          value={data ? `+${data.avgLift}%` : '+14.8%'}
          subtext="vs Baseline Model"
          tone="sky"
        />
        <MetricCard
          label="Inference Cost Reduction"
          value={data ? `-${data.tokenSavings}%` : '-22.4%'}
          subtext="Token Spend Saved"
          tone="cyan"
        />
      </MetricGrid>

      {/* Experiment Overview Card */}
      <SectionCard
        title={
          activeExp
            ? activeExp.name
            : 'Production LLM Router Optimization (GPT-4o vs Claude 3.5 vs Gemini 1.5)'
        }
        action={<StatusBadge label={activeExp ? activeExp.status : 'RUNNING'} tone="emerald" />}
      >
        <div className="space-y-4">
          <div>
            <span className="text-xs text-slate-400 font-mono uppercase block mb-1">
              Hypothesis
            </span>
            <p className="text-sm text-slate-200">
              {activeExp
                ? activeExp.hypothesis
                : 'Claude 3.5 Sonnet decreases hallucination while reducing latency compared to GPT-4o baseline.'}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-400 font-mono uppercase block mb-1">
              Optimization Objective
            </span>
            <span className="text-xs text-indigo-400 font-semibold">
              {activeExp ? activeExp.targetMetric : 'Hallucination Rate & Cost-Per-Inference'}
            </span>
          </div>
        </div>
      </SectionCard>

      {/* Interactive Traffic Allocation & Canary Controls */}
      <SectionCard
        title="Canary Deployment & Dynamic Traffic Split"
        action={
          <div className="flex items-center gap-3">
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-mono font-medium ${
                totalWeight === 100
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}
            >
              Total Split: {totalWeight}% {totalWeight === 100 ? '✓' : '(Must be 100%)'}
            </span>
            <button
              onClick={handleBalanceTraffic}
              className="px-3 py-1.5 text-xs rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            >
              Equal Split
            </button>
            <button
              onClick={handlePromoteWinner}
              className="px-3 py-1.5 text-xs rounded bg-indigo-600/80 hover:bg-indigo-600 text-white font-medium transition shadow-sm"
            >
              ⚡ Promote Winner (100%)
            </button>
          </div>
        }
      >
        <div className="space-y-5 pt-2">
          {variants.map((v) => {
            const currentVal = sliderWeights[v.id] ?? v.trafficWeight;
            const isControl = v.name.toLowerCase().includes('control');
            return (
              <div
                key={v.id}
                className="space-y-1.5 p-3 rounded-lg bg-slate-900/50 border border-slate-800/80"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-200">{v.name}</span>
                    <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                      {v.model}
                    </span>
                    {isControl && (
                      <span className="text-[10px] text-amber-400 border border-amber-400/30 px-1 rounded">
                        CONTROL
                      </span>
                    )}
                  </div>
                  <span className="font-mono font-bold text-slate-200 text-sm">{currentVal}%</span>
                </div>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={currentVal}
                    onChange={(e) => handleSliderChange(v.id, Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                </div>
              </div>
            );
          })}

          <div className="pt-2 flex justify-end">
            <button
              onClick={() => void handleSaveTraffic()}
              disabled={updatingTraffic || totalWeight !== 100}
              className="px-4 py-2 text-xs font-semibold rounded bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white transition shadow-sm"
            >
              {updatingTraffic ? 'Applying Allocation...' : 'Save & Apply Live Allocation'}
            </button>
          </div>
        </div>
      </SectionCard>

      {/* Multi-Model Variant Scorecard */}
      <SectionCard title="Multi-Model Variant Scorecard" noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/60 text-slate-400 uppercase font-mono text-[10px] tracking-wider border-b border-slate-800/80">
              <tr>
                <th className="py-3 px-4">Variant</th>
                <th className="py-3 px-4">Model</th>
                <th className="py-3 px-4">Traffic Split</th>
                <th className="py-3 px-4">Samples</th>
                <th className="py-3 px-4">Avg Latency</th>
                <th className="py-3 px-4">Cost / Req</th>
                <th className="py-3 px-4">Hallucination</th>
                <th className="py-3 px-4">Win Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {variants.map((v) => {
                const isControl = v.name.toLowerCase().includes('control');
                const sampleCount = v.sampleCount ?? 0;
                const avgLatency = v.avgLatencyMs ?? 0;
                const costPerReq = (v.avgTokenCost ?? 0).toFixed(4);
                const hallucination = v.avgHallucination ?? 0;
                const winRate = v.winRatePct ?? 0;

                return (
                  <tr key={v.id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-200">
                      {v.name}
                      {isControl && (
                        <span className="ml-2 text-[10px] text-amber-400 border border-amber-400/30 px-1 rounded">
                          Control
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400">{v.model}</td>
                    <td className="py-3 px-4 font-mono font-medium text-slate-200">
                      {v.trafficWeight}%
                    </td>
                    <td className="py-3 px-4 font-mono">{sampleCount.toLocaleString()}</td>
                    <td className="py-3 px-4 font-mono text-slate-300">{avgLatency} ms</td>
                    <td className="py-3 px-4 font-mono text-emerald-400 font-semibold">
                      ${costPerReq}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <span
                        className={
                          hallucination < 0.03
                            ? 'text-emerald-400'
                            : hallucination < 0.05
                              ? 'text-amber-400'
                              : 'text-rose-400'
                        }
                      >
                        {(hallucination * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-indigo-400">{winRate}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
