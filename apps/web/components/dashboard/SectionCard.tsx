import React from 'react';

interface SectionCardProps {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  noPadding?: boolean;
}

export function SectionCard({ title, action, children, noPadding = false }: SectionCardProps) {
  return (
    <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
        <h2 className="font-semibold text-slate-200 text-sm">{title}</h2>
        {action && <div>{action}</div>}
      </div>
      <div className={noPadding ? '' : 'p-5'}>{children}</div>
    </div>
  );
}
