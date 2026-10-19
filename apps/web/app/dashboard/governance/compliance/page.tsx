'use client';

import React, { useEffect, useState, useCallback } from 'react';

interface ComplianceViolation {
  id: string;
  policyId?: string;
  policyName?: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  status: 'OPEN' | 'RESOLVED' | 'IGNORED';
  detectedAt?: string;
}

interface ScanTarget {
  id: string;
  action: 'BLOCK' | 'LOG' | 'ALLOW';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  isEnabled: boolean;
}

export default function CompliancePage() {
  const [violations, setViolations] = useState<ComplianceViolation[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchViolations = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/governance/violations', {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to fetch compliance violations');
      const json = await res.json();
      setViolations(json.data || json || []);
      setError(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error loading compliance telemetry';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    async function init() {
      try {
        const res = await fetch('/api/admin/governance/violations', {
          credentials: 'include',
        });
        if (!res.ok) throw new Error('Failed to fetch compliance violations');
        const json = await res.json();
        if (!ignore) {
          setViolations(json.data || json || []);
          setError(null);
        }
      } catch (err: unknown) {
        if (!ignore) {
          const message = err instanceof Error ? err.message : 'Error loading compliance telemetry';
          setError(message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    void init();
    return () => {
      ignore = true;
    };
  }, []);

  const handleRefresh = useCallback(async () => {
    setLoading(true);
    await fetchViolations();
  }, [fetchViolations]);

  async function handleRunScan() {
    try {
      setScanning(true);
      setError(null);

      const runtimeSampleTargets: ScanTarget[] = [
        { id: 'pol-pii', action: 'BLOCK', severity: 'HIGH', isEnabled: true },
        { id: 'pol-rate', action: 'LOG', severity: 'LOW', isEnabled: true },
        { id: 'pol-unregistered-rule', action: 'ALLOW', severity: 'LOW', isEnabled: true },
      ];

      const res = await fetch('/api/admin/governance/compliance/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targets: runtimeSampleTargets }),
      });

      if (!res.ok) throw new Error('Compliance scan execution failed');
      await fetchViolations();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error executing compliance scan';
      setError(message);
    } finally {
      setScanning(false);
    }
  }

  const getSeverityBadge = (severity: ComplianceViolation['severity']) => {
    switch (severity) {
      case 'CRITICAL':
      case 'HIGH':
        return (
          <span className="px-2 py-0.5 text-xs font-semibold rounded bg-rose-950/80 text-rose-400 border border-rose-800">
            {severity}
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="px-2 py-0.5 text-xs font-semibold rounded bg-amber-950/80 text-amber-400 border border-amber-800">
            MEDIUM
          </span>
        );
      case 'LOW':
      default:
        return (
          <span className="px-2 py-0.5 text-xs font-semibold rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
            LOW
          </span>
        );
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center border-b border-zinc-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
            Compliance & Enforcement
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Real-time policy violations, runtime drift telemetry, and security rule audits.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => void handleRefresh()}
            disabled={loading || scanning}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-medium rounded-md transition disabled:opacity-50"
          >
            Refresh
          </button>
          <button
            onClick={handleRunScan}
            disabled={scanning || loading}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-md transition disabled:opacity-50"
          >
            {scanning ? 'Running Scan...' : 'Trigger Compliance Scan'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-950/50 border border-rose-800 rounded-lg text-rose-300 text-sm">
          {error}
        </div>
      )}

      <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center">
          <h2 className="text-base font-semibold text-zinc-200">Active Violations</h2>
          <span className="text-xs text-zinc-400">{violations.length} recorded violation(s)</span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-zinc-500">
            Loading compliance violations...
          </div>
        ) : violations.length === 0 ? (
          <div className="p-12 text-center text-sm text-zinc-500">
            No compliance violations detected. All policies are adhering to specifications.
          </div>
        ) : (
          <table className="w-full text-left text-sm text-zinc-300">
            <thead className="bg-zinc-950/60 text-xs uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-6 py-3">Severity</th>
                <th className="px-6 py-3">Rule / Target</th>
                <th className="px-6 py-3">Description</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Detected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {violations.map((violation) => (
                <tr key={violation.id} className="hover:bg-zinc-800/40 transition">
                  <td className="px-6 py-4">{getSeverityBadge(violation.severity)}</td>
                  <td className="px-6 py-4 font-mono text-xs text-zinc-200">
                    {violation.policyId || violation.policyName || violation.id}
                  </td>
                  <td className="px-6 py-4 text-zinc-300 text-xs max-w-md truncate">
                    {violation.description}
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-0.5 text-xs font-medium rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
                      {violation.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-zinc-400 text-xs">
                    {violation.detectedAt ? new Date(violation.detectedAt).toLocaleString() : 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
