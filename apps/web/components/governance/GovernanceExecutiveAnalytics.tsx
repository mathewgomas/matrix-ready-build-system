import React, { useEffect, useState } from 'react';

interface PostureData {
  complianceScore: number;
  auditReadiness: number;
  openViolations: number;
  mttrHours: number;
  policyCoverage: number;
  driftFrequency30d: number;
  driftFrequency60d: number;
  driftFrequency90d: number;
}

interface ReviewData {
  window: string;
  onTimeReviews: number;
  breachedReviews: number;
  slaCompliance: number;
  averageReviewHours: number;
}

export function GovernanceExecutiveAnalytics() {
  const [posture, setPosture] = useState<PostureData | null>(null);
  const [reviews, setReviews] = useState<ReviewData | null>(null);

  const refreshAnalytics = async () => {
    try {
      const [resPosture, resReviews] = await Promise.all([
        fetch('/api/admin/governance/analytics/posture'),
        fetch('/api/admin/governance/analytics/reviews?window=90'),
      ]);

      const dataPosture = await resPosture.json();
      const dataReviews = await resReviews.json();

      if (dataPosture?.success) {
        setPosture(dataPosture.data);
      }

      if (dataReviews?.success) {
        setReviews(dataReviews.data);
      }
    } catch (err) {
      console.error('Failed to load governance analytics', err);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [resPosture, resReviews] = await Promise.all([
          fetch('/api/admin/governance/analytics/posture'),
          fetch('/api/admin/governance/analytics/reviews?window=90'),
        ]);

        const dataPosture = await resPosture.json();
        const dataReviews = await resReviews.json();

        if (cancelled) return;

        if (dataPosture?.success) {
          setPosture(dataPosture.data);
        }

        if (dataReviews?.success) {
          setReviews(dataReviews.data);
        }
      } catch (err) {
        console.error('Failed to load governance analytics', err);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  const getScoreBadgeColor = (val: number) => {
    if (val >= 90) return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
    if (val >= 75) return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
  };

  const renderNarrative = (val: number) => {
    if (val >= 90) {
      return 'Governance posture is healthy. Audit readiness remains high and SLA compliance is within target thresholds.';
    }
    if (val >= 75) {
      return 'Governance posture requires attention. Several open violations are impacting overall compliance.';
    }
    return 'Governance posture is at risk. Immediate remediation is recommended for outstanding violations and SLA breaches.';
  };

  const score = posture?.complianceScore ?? 0;

  return (
    <div className="space-y-6 rounded-2xl border border-slate-800/80 bg-slate-900/40 p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white">Executive Posture & Decision Support</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Continuous risk scoring, SLA compliance, and trend telemetry
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refreshAnalytics()}
          className="px-3.5 py-1.5 rounded-lg bg-indigo-600/20 border border-indigo-500/40 hover:bg-indigo-600/30 text-indigo-300 text-xs font-semibold transition"
        >
          Refresh Analytics
        </button>
      </div>

      {/* Narrative Status Panel */}
      <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
        <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-semibold block mb-1">
          Executive Summary
        </span>
        <p data-testid="executive-narrative" className="text-sm text-slate-200">
          {renderNarrative(score)}
        </p>
      </div>

      {/* 5 Core Posture KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div
          data-testid="kpi-compliance-score"
          className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80"
        >
          <span className="text-xs text-slate-400 block mb-1">Compliance Score</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-white">
              {posture?.complianceScore ?? 0}%
            </span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${getScoreBadgeColor(score)}`}
            >
              {score >= 90 ? 'Healthy' : score >= 75 ? 'Caution' : 'Critical'}
            </span>
          </div>
        </div>

        <div
          data-testid="kpi-audit-readiness"
          className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80"
        >
          <span className="text-xs text-slate-400 block mb-1">Audit Readiness</span>
          <div className="text-2xl font-extrabold text-white">{posture?.auditReadiness ?? 0}%</div>
        </div>

        <div
          data-testid="kpi-open-violations"
          className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80"
        >
          <span className="text-xs text-slate-400 block mb-1">Open Violations</span>
          <div className="text-2xl font-extrabold text-white">{posture?.openViolations ?? 0}</div>
        </div>

        <div
          data-testid="kpi-mttr"
          className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80"
        >
          <span className="text-xs text-slate-400 block mb-1">MTTR</span>
          <div className="text-2xl font-extrabold text-white">
            {posture?.mttrHours ?? 0}{' '}
            <span className="text-xs font-normal text-slate-400">hrs</span>
          </div>
        </div>

        <div
          data-testid="kpi-sla-compliance"
          className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80"
        >
          <span className="text-xs text-slate-400 block mb-1">SLA Compliance</span>
          <div className="text-2xl font-extrabold text-white">{reviews?.slaCompliance ?? 100}%</div>
        </div>
      </div>

      {/* Drift & SLA Visualizations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          data-testid="drift-trend-card"
          className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80"
        >
          <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
            Policy Drift Occurrences
          </h3>
          <div className="flex items-end justify-around h-28 pt-4 border-t border-slate-800/60">
            <div className="flex flex-col items-center gap-1.5 w-16">
              <span className="text-xs font-mono text-slate-300">
                {posture?.driftFrequency30d ?? 0}
              </span>
              <div
                className="w-8 rounded-t bg-indigo-500/40 border border-indigo-400/40"
                style={{
                  height: `${Math.max(12, ((posture?.driftFrequency30d ?? 0) / 20) * 80)}px`,
                }}
              />
              <span className="text-[10px] text-slate-500 font-mono">30d</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 w-16">
              <span className="text-xs font-mono text-slate-300">
                {posture?.driftFrequency60d ?? 0}
              </span>
              <div
                className="w-8 rounded-t bg-indigo-500/60 border border-indigo-400/60"
                style={{
                  height: `${Math.max(12, ((posture?.driftFrequency60d ?? 0) / 20) * 80)}px`,
                }}
              />
              <span className="text-[10px] text-slate-500 font-mono">60d</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 w-16">
              <span className="text-xs font-mono text-slate-300">
                {posture?.driftFrequency90d ?? 0}
              </span>
              <div
                className="w-8 rounded-t bg-indigo-500 border border-indigo-400"
                style={{
                  height: `${Math.max(12, ((posture?.driftFrequency90d ?? 0) / 20) * 80)}px`,
                }}
              />
              <span className="text-[10px] text-slate-500 font-mono">90d</span>
            </div>
          </div>
        </div>

        <div
          data-testid="sla-trend-card"
          className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 flex flex-col justify-between"
        >
          <div>
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
              SLA Review Fulfillment (90d)
            </h3>
            <div className="space-y-3 pt-2">
              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>On-Time Reviews</span>
                  <span className="font-mono text-emerald-400">{reviews?.onTimeReviews ?? 0}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${reviews?.slaCompliance ?? 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>Breached Reviews</span>
                  <span className="font-mono text-rose-400">{reviews?.breachedReviews ?? 0}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-rose-500 transition-all duration-300"
                    style={{ width: `${reviews ? Math.max(0, 100 - reviews.slaCompliance) : 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
          <span className="text-[10px] text-slate-500 block pt-3 border-t border-slate-800/60 mt-3 font-mono">
            Average Review Duration: {reviews?.averageReviewHours ?? 0} hrs
          </span>
        </div>
      </div>
    </div>
  );
}
