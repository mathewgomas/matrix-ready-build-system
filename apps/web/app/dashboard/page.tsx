'use client';

export const dynamic = 'force-dynamic';

import React from 'react';
import Link from 'next/link';
import { useHealthCheck } from '@/lib/useHealthCheck';
import { HealthStatusCard } from './components/HealthStatusCard';
import { Sparkline } from './components/Sparkline';
import { ChaosControlCard } from './components/ChaosControlCard';

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export default function DashboardPage() {
  const { data, history, isLoading, refetch } = useHealthCheck({ intervalMs: 2500 });

  return (
    <main className="min-h-screen bg-neutral-950 px-6 py-8 text-neutral-100">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">QualityOps Dashboard</h1>
            <div className="flex items-center gap-3 mt-1">
              <p className="text-sm text-neutral-400">Sprint 1 • Platform Health</p>
              <Link href="/dashboard/quality" className="text-xs text-indigo-400 hover:underline">
                AI Quality →
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/dashboard/billing" className="text-xs text-emerald-400 hover:underline">
                Billing Monitor →
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/dashboard/releases" className="text-xs text-cyan-400 hover:underline">
                Release Governance →
              </Link>
              <span className="text-neutral-700">•</span>
              <Link
                href="/dashboard/quality-center"
                className="text-xs text-amber-400 hover:underline"
              >
                Quality Center →
              </Link>
              <span className="text-neutral-700">•</span>
              <Link href="/dashboard/executive" className="text-xs text-purple-400 hover:underline">
                Executive EQI →
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-neutral-900 border border-neutral-800 px-3 py-1.5 text-xs text-neutral-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Telemetry (2.5s)
            </span>
          </div>
        </div>

        {/* Top Metric Cards Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <HealthStatusCard />

          {/* Card 2: Latency p95 + Sparkline */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-neutral-400">API Latency (p95)</h3>
                <span
                  className={`text-xs font-semibold ${
                    (data?.performance?.p95Ms ?? 0) > 350 ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  p50: {data?.performance?.p50Ms ?? 0} ms
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-2xl font-semibold text-white tracking-tight">
                  {isLoading && !data ? '--' : `${data?.performance?.p95Ms ?? 0} ms`}
                </p>
                <Sparkline
                  data={history.p95}
                  gradientId="latencyGradient"
                  color="#10B981"
                  width={100}
                  height={32}
                />
              </div>
            </div>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Target: {'<'} 350 ms</span>
              <span>Samples: {data?.performance?.samples ?? 0}</span>
            </div>
          </div>

          {/* Card 3: Error Rate & Apdex + Sparkline */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-neutral-400">HTTP 5xx Rate</h3>
                <span className="text-xs font-semibold text-emerald-400">
                  Apdex: {data?.performance?.apdexScore ?? '1.00'}
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-2xl font-semibold text-white tracking-tight">
                  {isLoading && !data ? '--' : `${data?.performance?.errorRate5xx ?? 0}%`}
                </p>
                <Sparkline
                  data={history.errorRate}
                  gradientId="errorGradient"
                  color="#F59E0B"
                  width={100}
                  height={32}
                />
              </div>
            </div>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Target: {'<'} 0.10%</span>
              <span>Total Reqs: {data?.performance?.totalRequests ?? 0}</span>
            </div>
          </div>

          {/* Card 4: Memory & CPU + Sparkline */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-neutral-400">Memory RSS</h3>
                <span className="text-xs font-mono text-neutral-400">
                  Load: {data?.system?.loadAverage1m ?? 0}
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-2xl font-semibold text-white tracking-tight">
                  {isLoading && !data ? '--' : `${data?.system?.processMemory?.rssMb ?? 0} MB`}
                </p>
                <Sparkline
                  data={history.memoryRss}
                  gradientId="memoryGradient"
                  color="#6366F1"
                  width={100}
                  height={32}
                />
              </div>
            </div>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Heap: {data?.system?.processMemory?.heapUsedMb ?? 0} MB</span>
              <span>Uptime: {formatUptime(data?.uptime?.processSeconds ?? 0)}</span>
            </div>
          </div>
        </div>

        {/* Chaos Controller Panel */}
        <ChaosControlCard onConfigChange={() => refetch()} />

        {/* Telemetry Footprint Breakdown */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-6">
            <h2 className="text-base font-semibold text-white">System Hardware Footprint</h2>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between border-b border-neutral-800/60 pb-2">
                <span className="text-neutral-400">CPU Architecture</span>
                <span className="font-mono text-neutral-200">
                  {data?.system?.cpuModel ?? '--'} ({data?.system?.cpuCount ?? 0} Cores)
                </span>
              </div>
              <div className="flex justify-between border-b border-neutral-800/60 pb-2">
                <span className="text-neutral-400">System RAM Usage</span>
                <span className="font-mono text-neutral-200">
                  {data?.system?.memory?.usedMb ?? 0} MB / {data?.system?.memory?.totalMb ?? 0} MB (
                  {data?.system?.memory?.usagePercentage ?? 0}%)
                </span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-neutral-400">Host OS Uptime</span>
                <span>
                  Uptime:{' '}
                  {data?.uptime?.processSeconds ? formatUptime(data.uptime.processSeconds) : '--'}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-6">
            <h2 className="text-base font-semibold text-white">Latency Percentile Distribution</h2>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between border-b border-neutral-800/60 pb-2">
                <span className="text-neutral-400">p50 (Median Response)</span>
                <span className="font-mono text-emerald-400">
                  {data?.performance?.p50Ms ?? 0} ms
                </span>
              </div>
              <div className="flex justify-between border-b border-neutral-800/60 pb-2">
                <span className="text-neutral-400">p95 (Tail Latency)</span>
                <span className="font-mono text-rose-400">{data?.performance?.p99Ms ?? 0} ms</span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-neutral-400">p99 (Peak Outliers)</span>
                <span className="font-mono text-rose-400">{data?.performance?.p99Ms ?? 0} ms</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
