import React from 'react';

interface MetricCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  tone?: 'emerald' | 'sky' | 'cyan' | 'purple' | 'rose' | 'amber' | 'white';
}

const valueColorMap: Record<string, string> = {
  emerald: 'text-emerald-400',
  sky: 'text-sky-400',
  cyan: 'text-cyan-400',
  purple: 'text-purple-400',
  rose: 'text-rose-400',
  amber: 'text-amber-400',
  white: 'text-white',
};

export function MetricCard({ label, value, subtext, tone = 'white' }: MetricCardProps) {
  return (
    <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
      <span className="text-xs text-slate-400 block mb-1">{label}</span>
      <div className={`text-2xl font-extrabold ${valueColorMap[tone]}`}>{value}</div>
      {subtext && <span className="text-[11px] text-slate-500 mt-1 block">{subtext}</span>}
    </div>
  );
}

export function MetricGrid({
  children,
  columns = 4,
}: {
  children: React.ReactNode;
  columns?: 2 | 3 | 4;
}) {
  const colClass =
    columns === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : columns === 3
        ? 'grid-cols-1 md:grid-cols-3'
        : 'grid-cols-2 md:grid-cols-4';

  return <div className={`grid ${colClass} gap-4`}>{children}</div>;
}
