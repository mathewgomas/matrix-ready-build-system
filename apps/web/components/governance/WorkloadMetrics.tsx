'use client';

import React from 'react';
import { ReviewMetrics } from '@/lib/api/governance-reviews';

interface WorkloadMetricsProps {
  metrics: ReviewMetrics;
}

export function WorkloadMetrics({ metrics }: WorkloadMetricsProps) {
  const { totalPending, onTimeCount, breachedCount, escalatedCount, byStage } = metrics;

  const onTimePct = totalPending ? Math.round((onTimeCount / totalPending) * 100) : 100;
  const breachedPct = totalPending ? Math.round((breachedCount / totalPending) * 100) : 0;
  const escalatedPct = totalPending ? Math.round((escalatedCount / totalPending) * 100) : 0;

  const stages: Array<'SECURITY' | 'COMPLIANCE' | 'LEGAL'> = ['SECURITY', 'COMPLIANCE', 'LEGAL'];

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-6 space-y-6">
      <div className="flex justify-between items-center border-b border-zinc-800 pb-4">
        <div>
          <h3 className="text-base font-bold text-zinc-100">
            Review Velocity & Pipeline Distribution
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Throughput health across regulatory review queues
          </p>
        </div>
        <span className="text-xs font-mono text-zinc-400">
          Capacity:{' '}
          <span className="text-zinc-200 font-semibold">{totalPending} Active Reviews</span>
        </span>
      </div>

      {/* Aggregate SLA Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-zinc-400">SLA Adherence Breakdown</span>
          <span className="text-emerald-400">{onTimePct}% Compliant</span>
        </div>
        <div className="h-3 w-full bg-zinc-950 rounded-full overflow-hidden flex border border-zinc-800">
          <div
            style={{ width: `${onTimePct}%` }}
            className="bg-emerald-500 h-full transition-all"
            title={`On Time: ${onTimePct}%`}
          />
          <div
            style={{ width: `${breachedPct}%` }}
            className="bg-amber-500 h-full transition-all"
            title={`Breached: ${breachedPct}%`}
          />
          <div
            style={{ width: `${escalatedPct}%` }}
            className="bg-rose-500 h-full transition-all"
            title={`Escalated: ${escalatedPct}%`}
          />
        </div>
        <div className="flex justify-between text-[11px] text-zinc-400 pt-1 font-mono">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> On-Time ({onTimeCount})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" /> SLA Breached ({breachedCount})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500" /> Escalated ({escalatedCount})
          </span>
        </div>
      </div>

      {/* Bottlenecks by Stage */}
      <div className="space-y-3 pt-2 border-t border-zinc-800/80">
        <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Bottlenecks by Stage
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {stages.map((stage) => {
            const count = byStage[stage] || 0;
            const stagePct = totalPending ? Math.round((count / totalPending) * 100) : 0;

            const badgeStyles = {
              SECURITY: 'border-blue-900/60 bg-blue-950/30 text-blue-400',
              COMPLIANCE: 'border-purple-900/60 bg-purple-950/30 text-purple-400',
              LEGAL: 'border-orange-900/60 bg-orange-950/30 text-orange-400',
            }[stage];

            return (
              <div key={stage} className={`p-3 rounded-md border ${badgeStyles} space-y-1.5`}>
                <div className="flex justify-between items-center text-xs font-bold">
                  <span>{stage}</span>
                  <span className="font-mono text-zinc-300">{count}</span>
                </div>
                <div className="h-1.5 w-full bg-zinc-950 rounded-full overflow-hidden">
                  <div style={{ width: `${stagePct}%` }} className="bg-current h-full opacity-80" />
                </div>
                <div className="text-[10px] text-zinc-400 font-mono text-right">
                  {stagePct}% of pending queue
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
