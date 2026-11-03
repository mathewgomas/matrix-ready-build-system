'use client';

import React, { useEffect, useState } from 'react';
import type { BillingOverview } from '@repo/schemas';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function BillingMonitorPage() {
  const [data, setData] = useState<BillingOverview | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [limitInput, setLimitInput] = useState<number>(300);
  const [isUpdatingLimit, setIsUpdatingLimit] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadBilling = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE}/api/billing/overview`);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const json = await res.json();
        if (!cancelled) {
          setData(json);
          setLimitInput(json.spendingLimitUsd);
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unknown error');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadBilling();

    return () => {
      cancelled = true;
    };
  }, []);

  const refreshBilling = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/billing/overview`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = await res.json();
      setData(json);
      setLimitInput(json.spendingLimitUsd);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateLimit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsUpdatingLimit(true);
      const res = await fetch(`${API_BASE}/api/billing/limit`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spendingLimitUsd: Number(limitInput) }),
      });
      if (!res.ok) throw new Error('Failed to update limit');
      await refreshBilling();
    } catch (err) {
      console.error(err);
    } finally {
      setIsUpdatingLimit(false);
    }
  };

  const projects = data?.projects ?? [];
  const invoices = data?.invoices ?? [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/30">
              Tier: {data?.plan ?? 'PRO'} Plan
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            Billing Monitor & Multi-Tenant Quotas
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Usage-based metering, project token quotas, and monthly spending guardrails
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={refreshBilling}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition flex items-center gap-2"
          >
            <span>🔄</span> {loading ? 'Refreshing...' : 'Refresh Usage'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          Failed to load billing metrics: {error}
        </div>
      )}

      {/* Quota & Spending Limit Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Monthly Spend / Cap</span>
            <span className="text-xs font-semibold text-purple-400">
              {data?.spendingProgressPct ?? 0}%
            </span>
          </div>
          <div className="text-2xl font-extrabold text-white">
            ${data?.currentSpendUsd.toFixed(2) ?? '0.00'}{' '}
            <span className="text-sm font-normal text-slate-400">
              / ${data?.spendingLimitUsd.toFixed(2) ?? '0.00'}
            </span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className="bg-purple-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, data?.spendingProgressPct ?? 0)}%` }}
            />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Token Consumption</span>
            <span className="text-xs font-semibold text-sky-400">
              {data?.budgetProgressPct ?? 0}%
            </span>
          </div>
          <div className="text-2xl font-extrabold text-white">
            {((data?.totalTokensUsed ?? 0) / 1000000).toFixed(2)}M{' '}
            <span className="text-sm font-normal text-slate-400">
              / {((data?.tokenBudget ?? 1) / 1000000).toFixed(0)}M Tokens
            </span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className="bg-sky-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, data?.budgetProgressPct ?? 0)}%` }}
            />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-2">Adjust Spending Limit ($ USD)</span>
          <form onSubmit={handleUpdateLimit} className="flex gap-2">
            <input
              type="number"
              min={10}
              max={50000}
              value={limitInput}
              onChange={(e) => setLimitInput(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-purple-500"
            />
            <button
              type="submit"
              disabled={isUpdatingLimit}
              className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition whitespace-nowrap"
            >
              {isUpdatingLimit ? 'Saving...' : 'Save Limit'}
            </button>
          </form>
        </div>
      </div>

      {/* Project Breakdown & Invoices */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Project Token Breakdown */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80">
            <h2 className="font-semibold text-slate-200 text-sm">Project Usage Breakdown</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/60 text-slate-400 uppercase font-mono text-[10px] tracking-wider border-b border-slate-800/80">
                <tr>
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Tokens</th>
                  <th className="py-3 px-4">Cost (USD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {projects.map((p: (typeof projects)[number]) => (
                  <tr key={p.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-4 font-medium text-slate-200">{p.name}</td>
                    <td className="py-3 px-4 font-mono">{(p.tokensUsed / 1000000).toFixed(2)}M</td>
                    <td className="py-3 px-4 font-mono text-purple-400">${p.costUsd.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Invoices */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80">
            <h2 className="font-semibold text-slate-200 text-sm">Recent Invoices</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/60 text-slate-400 uppercase font-mono text-[10px] tracking-wider border-b border-slate-800/80">
                <tr>
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Period</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {invoices.map((inv: (typeof invoices)[number]) => (
                  <tr key={inv.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-4 font-mono text-white">{inv.invoiceNumber}</td>
                    <td className="py-3 px-4 text-slate-400">{inv.period}</td>
                    <td className="py-3 px-4 font-mono font-semibold">
                      ${inv.amountUsd.toFixed(2)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
