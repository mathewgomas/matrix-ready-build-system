'use client';

import React from 'react';

export interface AuditEventItem {
  id: string;
  action: string;
  actorEmail: string;
  resource: string;
  ipAddress: string;
  metadata: string;
  createdAt: string;
}

interface AuditTimelineProps {
  events: AuditEventItem[];
}

export function AuditTimeline({ events }: AuditTimelineProps) {
  const getActionColor = (action: string) => {
    if (action.includes('ACTIVATED') || action.includes('APPROVED'))
      return 'border-emerald-500 text-emerald-400';
    if (action.includes('REJECTED') || action.includes('ESCALATED') || action.includes('DRIFT'))
      return 'border-rose-500 text-rose-400';
    return 'border-blue-500 text-blue-400';
  };

  return (
    <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-800">
      {events.map((event) => {
        let parsedMeta = {};
        try {
          parsedMeta = JSON.parse(event.metadata);
        } catch {
          parsedMeta = { raw: event.metadata };
        }

        return (
          <div key={event.id} className="relative group">
            {/* Timeline node */}
            <div
              className={`absolute -left-6 top-1.5 w-3 h-3 rounded-full bg-zinc-950 border-2 ${getActionColor(event.action)}`}
            />

            <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-md text-xs space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-zinc-200">{event.action}</span>
                <span className="text-zinc-500 font-mono text-[11px]">
                  {new Date(event.createdAt).toLocaleString()}
                </span>
              </div>

              <div className="text-zinc-400">
                Actor: <span className="text-zinc-300 font-mono">{event.actorEmail}</span> (
                {event.ipAddress})
              </div>

              <div className="text-zinc-500 font-mono text-[11px] truncate">
                Resource: {event.resource}
              </div>

              <pre className="p-2 bg-zinc-950 border border-zinc-800/80 rounded text-[11px] font-mono text-zinc-400 overflow-x-auto">
                {JSON.stringify(parsedMeta, null, 2)}
              </pre>
            </div>
          </div>
        );
      })}
    </div>
  );
}
