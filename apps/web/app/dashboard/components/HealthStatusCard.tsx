'use client';

import React from 'react';
import { useHealthCheck } from '@/lib/useHealthCheck';

export function HealthStatusCard() {
  const { data, isLoading, isError, error, refetch, lastChecked } = useHealthCheck({
    intervalMs: 3000,
    enabled: true,
  });

  const getStatusBadge = () => {
    if (isLoading && !data) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-400 border border-amber-500/20">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
          Connecting
        </span>
      );
    }

    if (isError) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-400 border border-rose-500/20">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
          Offline
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400 border border-emerald-500/20">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        Operational
      </span>
    );
  };

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm backdrop-blur-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-neutral-400">Platform Health</h3>
          <div>{getStatusBadge()}</div>
        </div>
        <p className="mt-2 text-2xl font-semibold text-white tracking-tight">
          {isLoading && !data ? 'Checking...' : isError ? 'Service Degraded' : 'All Systems Go'}
        </p>
      </div>

      <div className="mt-4 border-t border-neutral-800/80 pt-3">
        <div className="grid grid-cols-2 gap-2 text-xs text-neutral-400">
          <div>
            <span className="text-neutral-500">Service: </span>
            <span className="font-mono text-neutral-300">{data?.service ?? 'api'}</span>
          </div>
          <div>
            <span className="text-neutral-500">Port: </span>
            <span className="font-mono text-neutral-300">{data?.port ?? '4000'}</span>
          </div>
        </div>

        {isError && (
          <div className="mt-2 rounded bg-rose-950/40 p-2 text-[11px] text-rose-300 border border-rose-900/50">
            {error?.message || 'Backend unreachable'}
          </div>
        )}

        <div className="mt-3 flex items-center justify-between text-[11px] text-neutral-500">
          <span>{lastChecked ? `Updated ${lastChecked.toLocaleTimeString()}` : 'Waiting...'}</span>
          <button
            onClick={() => refetch()}
            className="text-neutral-400 hover:text-white transition cursor-pointer"
          >
            Check Now
          </button>
        </div>
      </div>
    </div>
  );
}
