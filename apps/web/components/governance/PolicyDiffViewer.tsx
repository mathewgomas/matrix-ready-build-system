'use client';

import React from 'react';

interface PolicySnapshot {
  id: string;
  name: string;
  category: string;
  description: string;
  severity: string;
  action: string;
  version: number;
  [key: string]: unknown;
}

interface PolicyDiffViewerProps {
  previous: PolicySnapshot | null;
  current: PolicySnapshot;
}

export function PolicyDiffViewer({ previous, current }: PolicyDiffViewerProps) {
  const fields: (keyof PolicySnapshot)[] = [
    'name',
    'category',
    'severity',
    'action',
    'description',
  ];

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4 space-y-4">
      <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
        <h4 className="text-sm font-semibold text-zinc-200">
          Snapshot Comparison: v{previous ? previous.version : 0} ➔ v{current.version}
        </h4>
        <span className="text-xs font-mono text-zinc-500">ID: {current.id}</span>
      </div>

      <div className="grid grid-cols-2 gap-4 text-xs font-mono">
        <div className="border-r border-zinc-800 pr-2">
          <div className="font-bold text-zinc-400 mb-2 uppercase">
            Previous Version (v{previous?.version ?? 'N/A'})
          </div>
          {!previous ? (
            <div className="text-zinc-600 italic">Initial baseline revision</div>
          ) : (
            fields.map((field) => (
              <div key={field} className="py-1">
                <span className="text-zinc-500">{field}: </span>
                <span
                  className={
                    previous[field] !== current[field]
                      ? 'text-rose-400 bg-rose-950/40 px-1 rounded'
                      : 'text-zinc-300'
                  }
                >
                  {String(previous[field])}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="pl-2">
          <div className="font-bold text-zinc-400 mb-2 uppercase">
            Active Revision (v{current.version})
          </div>
          {fields.map((field) => {
            const hasChanged = previous && previous[field] !== current[field];
            return (
              <div key={field} className="py-1">
                <span className="text-zinc-500">{field}: </span>
                <span
                  className={
                    hasChanged
                      ? 'text-emerald-400 bg-emerald-950/40 px-1 rounded font-semibold'
                      : 'text-zinc-300'
                  }
                >
                  {String(current[field])}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
