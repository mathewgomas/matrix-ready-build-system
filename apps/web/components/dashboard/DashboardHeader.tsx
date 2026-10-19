import React from 'react';

interface DashboardHeaderProps {
  badgeText?: string;
  badgeTone?: 'emerald' | 'rose' | 'amber' | 'sky' | 'indigo' | 'purple';
  title: string;
  description: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  actions?: React.ReactNode;
}

export function DashboardHeader({
  badgeText,
  badgeTone = 'indigo',
  title,
  description,
  onRefresh,
  isRefreshing = false,
  actions,
}: DashboardHeaderProps) {
  const badgeClasses: Record<string, string> = {
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    rose: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    sky: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
    indigo: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
      <div>
        {badgeText && (
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`px-2 py-0.5 rounded text-xs font-semibold border ${badgeClasses[badgeTone]}`}
            >
              {badgeText}
            </span>
          </div>
        )}
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">{title}</h1>
        <p className="text-sm text-slate-400 mt-1">{description}</p>
      </div>

      <div className="flex items-center gap-3">
        {actions}
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition flex items-center gap-2 disabled:opacity-50"
          >
            <span>🔄</span> {isRefreshing ? 'Refreshing...' : 'Refresh Telemetry'}
          </button>
        )}
      </div>
    </div>
  );
}
