import React from 'react';

type BadgeTone = 'emerald' | 'rose' | 'amber' | 'sky' | 'indigo' | 'purple' | 'slate';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  size?: 'sm' | 'xs';
}

const toneMap: Record<BadgeTone, string> = {
  emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  rose: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
  amber: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  sky: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
  indigo: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30',
  purple: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
  slate: 'bg-slate-800 text-slate-300 border-slate-700',
};

export function StatusBadge({ label, tone = 'slate', size = 'xs' }: StatusBadgeProps) {
  const sizeClass = size === 'xs' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';
  return (
    <span
      className={`inline-flex items-center rounded font-semibold border ${toneMap[tone]} ${sizeClass}`}
    >
      {label}
    </span>
  );
}
