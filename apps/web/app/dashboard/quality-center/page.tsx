'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQualityCenter, Incident } from '@/lib/useQualityCenter';
import { Sparkline } from '../components/Sparkline';

export default function QualityCenterPage() {
  const { data, historyMttr, isLoading, refetch, updateIncidentStatus, createDefect } =
    useQualityCenter({ intervalMs: 3500 });
  const [showDefectModal, setShowDefectModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<'P0' | 'P1' | 'P2'>('P1');
  const [newType, setNewType] = useState<'REGRESSION' | 'SECURITY' | 'PERFORMANCE' | 'FUNCTIONAL'>(
    'REGRESSION'
  );

  const handleCreateDefect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle) return;
    createDefect({
      title: newTitle,
      priority: newPriority,
      type: newType,
      escapedToProd: true,
      affectedVersion: 'v1.4.2',
      assignedTo: 'triaged-engineer',
    });
    setNewTitle('');
    setShowDefectModal(false);
  };

  return (
    <main className="min-h-screen bg-neutral-950 px-6 py-8 text-neutral-100">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-neutral-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-neutral-400 mb-1">
              <Link href="/dashboard" className="hover:text-neutral-200 transition">
                Platform Dashboard
              </Link>
              <span>/</span>
              <span className="text-amber-400">Sprint 4 • Remediation Ops & Quality Center</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>🎯</span> Quality Center & Incident Response
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowDefectModal(true)}
              className="rounded-md bg-amber-500/20 border border-amber-500/40 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/30 transition"
            >
              + Log Defect
            </button>
            <button
              onClick={() => refetch()}
              className="rounded-md bg-neutral-900 border border-neutral-800 px-3 py-1.5 text-xs text-neutral-300 hover:bg-neutral-800 transition"
            >
              Refresh Ops
            </button>
          </div>
        </div>

        {/* Top Operational KPI Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: MTTR + Sparkline */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-neutral-400">
                  Mean Time to Resolve (MTTR)
                </h3>
                <span className="text-xs font-semibold text-emerald-400">Target {'<'} 45m</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-2xl font-semibold text-white tracking-tight">
                  {isLoading && !data ? '--' : `${data?.metrics.mttrMinutes} min`}
                </p>
                <Sparkline
                  data={historyMttr}
                  gradientId="mttrGradient"
                  color="#F59E0B"
                  width={90}
                  height={30}
                />
              </div>
            </div>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>MTTD: {data?.metrics.mttdMinutes ?? '--'}m</span>
              <span>MTTA: {data?.metrics.mttaMinutes ?? '--'}m</span>
            </div>
          </div>

          {/* Card 2: Defect Escape Rate */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-neutral-400">Defect Escape Rate</h3>
              <span
                className={`text-xs font-semibold ${
                  (data?.metrics.defectEscapeRate ?? 0) > 5 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                Target {'<'} 3.0%
              </span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tracking-tight">
              {isLoading && !data ? '--' : `${data?.metrics.defectEscapeRate}%`}
            </p>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Production Escapes</span>
              <span>Shift-Left Metric</span>
            </div>
          </div>

          {/* Card 3: Bug Reopen Rate */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-neutral-400">Bug Reopen Rate</h3>
              <span className="text-xs font-semibold text-emerald-400">Target {'<'} 5.0%</span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tracking-tight">
              {isLoading && !data ? '--' : `${data?.metrics.bugReopenRate}%`}
            </p>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Fix Quality Index</span>
              <span>Verification Gate</span>
            </div>
          </div>

          {/* Card 4: Active Incidents */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-neutral-400">Active Incidents</h3>
              <span
                className={`text-xs font-semibold ${
                  (data?.metrics.activeIncidentsCount ?? 0) > 0
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {(data?.metrics.activeIncidentsCount ?? 0) > 0 ? 'Remediation Active' : 'All Clear'}
              </span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tracking-tight">
              {isLoading && !data ? '--' : `${data?.metrics.activeIncidentsCount} Open`}
            </p>
            <div className="mt-4 flex justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-3">
              <span>Open Defects: {data?.metrics.openDefectsCount ?? 0}</span>
              <span>PagerDuty Sync</span>
            </div>
          </div>
        </div>

        {/* Incidents & Defect Tracking Workspaces */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Active Incidents Command Feed */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Live Incident Command</h2>
              <span className="text-xs text-neutral-500">Auto-correlated alerting</span>
            </div>

            <div className="space-y-3">
              {data?.incidents.map((inc) => (
                <div
                  key={inc.id}
                  className="rounded-lg border border-neutral-800 bg-neutral-950/60 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
                          inc.severity === 'SEV-1'
                            ? 'bg-rose-950 text-rose-300 border border-rose-800'
                            : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}
                      >
                        {inc.severity}
                      </span>
                      <span className="font-mono text-xs text-neutral-400">{inc.id}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={inc.status}
                        onChange={(e) =>
                          updateIncidentStatus(inc.id, e.target.value as Incident['status'])
                        }
                        className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
                      >
                        <option value="INVESTIGATING">INVESTIGATING</option>
                        <option value="IDENTIFIED">IDENTIFIED</option>
                        <option value="MONITORING">MONITORING</option>
                        <option value="RESOLVED">RESOLVED</option>
                      </select>
                    </div>
                  </div>

                  <p className="text-sm font-medium text-white">{inc.title}</p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-400 pt-1 border-t border-neutral-800/60">
                    <span>
                      Service: <strong className="text-neutral-300">{inc.service}</strong>
                    </span>
                    <span>
                      Lead: <strong className="text-neutral-300">{inc.commander}</strong>
                    </span>
                    <span>
                      MTTD: <strong className="text-amber-300">{inc.mttdMinutes}m</strong>
                    </span>
                    {inc.status === 'RESOLVED' && (
                      <span>
                        MTTR: <strong className="text-emerald-300">{inc.mttrMinutes}m</strong>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Defect Backlog Stream */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                Defect Tracker (Jira/Linear Sync)
              </h2>
              <span className="text-xs text-neutral-500">Bi-directional registry</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-800 text-neutral-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="pb-3">Defect</th>
                    <th className="pb-3">Priority</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Escaped</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60">
                  {data?.defects.map((def) => (
                    <tr key={def.id} className="hover:bg-neutral-800/30 transition">
                      <td className="py-3">
                        <div className="font-mono text-neutral-400">{def.id}</div>
                        <div
                          className="text-neutral-200 font-medium max-w-[180px] truncate"
                          title={def.title}
                        >
                          {def.title}
                        </div>
                      </td>
                      <td className="py-3">
                        <span
                          className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                            def.priority === 'P0'
                              ? 'bg-rose-950 text-rose-300 border border-rose-800'
                              : 'bg-amber-950 text-amber-300 border border-amber-800'
                          }`}
                        >
                          {def.priority}
                        </span>
                      </td>
                      <td className="py-3 text-neutral-400">{def.type}</td>
                      <td className="py-3">
                        {def.escapedToProd ? (
                          <span className="text-rose-400 font-medium">Prod</span>
                        ) : (
                          <span className="text-neutral-500">Pre-Prod</span>
                        )}
                      </td>
                      <td className="py-3">
                        <span
                          className={`text-[11px] ${
                            def.status === 'RESOLVED' ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          ● {def.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Modal: Log Defect */}
        {showDefectModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-xl border border-neutral-800 bg-neutral-900 p-6 shadow-xl space-y-4">
              <h3 className="text-lg font-semibold text-white">Log Defect / Regression</h3>
              <form onSubmit={handleCreateDefect} className="space-y-4 text-xs">
                <div>
                  <label htmlFor="defect-summary" className="block text-neutral-400 mb-1">
                    Defect Summary
                  </label>
                  <input
                    id="defect-summary"
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Memory leak on long-running WebSocket subscription"
                    className="w-full rounded bg-neutral-950 border border-neutral-800 px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="defect-priority" className="block text-neutral-400 mb-1">
                      Priority
                    </label>
                    <select
                      id="defect-priority"
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value as 'P0' | 'P1' | 'P2')}
                      className="w-full rounded bg-neutral-950 border border-neutral-800 px-3 py-2 text-white focus:outline-none"
                    >
                      <option value="P0">P0 - Blocker</option>
                      <option value="P1">P1 - High</option>
                      <option value="P2">P2 - Medium</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="defect-type" className="block text-neutral-400 mb-1">
                      Defect Type
                    </label>
                    <select
                      id="defect-type"
                      value={newType}
                      onChange={(e) =>
                        setNewType(
                          e.target.value as 'REGRESSION' | 'SECURITY' | 'PERFORMANCE' | 'FUNCTIONAL'
                        )
                      }
                      className="w-full rounded bg-neutral-950 border border-neutral-800 px-3 py-2 text-white focus:outline-none"
                    >
                      <option value="REGRESSION">Regression</option>
                      <option value="SECURITY">Security</option>
                      <option value="PERFORMANCE">Performance</option>
                      <option value="FUNCTIONAL">Functional</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setShowDefectModal(false)}
                    className="px-3 py-1.5 rounded text-neutral-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded bg-amber-500 font-semibold text-neutral-950 hover:bg-amber-400"
                  >
                    Submit Defect
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
