'use client';

import { useEffect, useState, FormEvent, useRef, useCallback } from 'react';

interface QualityMetric {
  id?: string;
  week: string;
  buildPass: boolean;
  lintPass: boolean;
  e2ePass: boolean;
  coverage: number | null;
  commits: number | null;
  testStatus: string | null;
  buildStatus: string | null;
}

export default function QualityAdminPage() {
  const [metrics, setMetrics] = useState<QualityMetric[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [retryAttempt, setRetryAttempt] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form State
  const [week, setWeek] = useState<string>('2026-W32');
  const [buildPass, setBuildPass] = useState<boolean>(true);
  const [lintPass, setLintPass] = useState<boolean>(true);
  const [e2ePass, setE2ePass] = useState<boolean>(true);
  const [coverage, setCoverage] = useState<string>('85.5');
  const [commits, setCommits] = useState<string>('12');

  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchMetrics = useCallback(
    async (maxRetries = 3, initialDelay = 1000, explicitController?: AbortController) => {
      let controller = explicitController;

      if (!controller) {
        if (abortControllerRef.current) {
          abortControllerRef.current.abort();
        }
        controller = new AbortController();
        abortControllerRef.current = controller;
      }

      setError(null);
      setLoading(true);
      setRetryAttempt(0);

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        if (controller.signal.aborted) return;

        try {
          const res = await fetch('/api/quality', { signal: controller.signal });

          if (!res.ok) {
            throw new Error(`Server returned status ${res.status}`);
          }

          const json = await res.json();

          if (json.success && Array.isArray(json.data)) {
            setMetrics(json.data);
            setLoading(false);
            setRetryAttempt(0);
            return;
          } else {
            throw new Error(json.error || 'Invalid quality payload received');
          }
        } catch (err: unknown) {
          if ((err instanceof Error && err.name === 'AbortError') || controller.signal.aborted) {
            return;
          }

          if (attempt < maxRetries) {
            setRetryAttempt(attempt);
            const backoffTime = initialDelay * Math.pow(2, attempt - 1);

            try {
              await new Promise<void>((resolve, reject) => {
                const timeoutId = setTimeout(resolve, backoffTime);
                controller.signal.addEventListener(
                  'abort',
                  () => {
                    clearTimeout(timeoutId);
                    reject(new DOMException('Aborted during delay', 'AbortError'));
                  },
                  { once: true }
                );
              });
            } catch (delayErr: unknown) {
              if (delayErr instanceof Error && delayErr.name === 'AbortError') return;
            }
          } else {
            setError('Unable to load quality metrics after multiple attempts.');
            setLoading(false);
            setRetryAttempt(0);
          }
        }
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    abortControllerRef.current = controller;

    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        fetchMetrics(3, 1000, controller);
      }
    });

    return () => {
      controller.abort();
    };
  }, [fetchMetrics]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);

    const payload = {
      week: week.trim(),
      buildPass,
      lintPass,
      e2ePass,
      coverage: coverage ? parseFloat(coverage) : null,
      commits: commits ? parseInt(commits, 10) : null,
      testStatus: e2ePass ? 'PASS' : 'FAIL',
      buildStatus: buildPass ? 'PASS' : 'FAIL',
    };

    try {
      const res = await fetch('/api/quality', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: abortControllerRef.current?.signal,
      });

      const json = await res.json();

      if (res.ok && json.success) {
        setMessage({ type: 'success', text: `Quality metrics for ${week} updated successfully!` });
        fetchMetrics();
      } else {
        setMessage({ type: 'error', text: json.error || 'Failed to save quality metric.' });
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setMessage({ type: 'error', text: 'Network error: Unable to reach the server.' });
    } finally {
      setSubmitting(false);
    }
  };

  const latestMetric = metrics[metrics.length - 1];

  if (loading) {
    return (
      <div className="p-8 max-w-7xl mx-auto">
        <div className="bg-surface rounded-xl border border-border shadow-sm p-12 text-center flex flex-col items-center justify-center space-y-4">
          <div className="relative">
            <div className="w-12 h-12 border-4 border-border border-t-primary rounded-full animate-spin"></div>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-primary">
              {retryAttempt > 0
                ? `Retrying Connection (Attempt ${retryAttempt} of 3)...`
                : 'Loading Quality Dashboard...'}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {retryAttempt > 0
                ? 'Server didn&apos;t respond immediately. Retrying with exponential backoff...'
                : 'Please wait while we fetch the latest quality data.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 max-w-7xl mx-auto">
        <div className="bg-danger/10 border border-danger/20 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-danger">Failed to Load Data</h2>
          <p className="mt-2 text-danger">{error}</p>
          <button
            onClick={() => fetchMetrics()}
            className="mt-4 px-4 py-2 bg-danger text-surface rounded-md hover:opacity-90 font-medium transition-colors"
          >
            Retry Now
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-primary">Quality Admin Console</h1>
        <p className="text-sm text-muted mt-1">
          Manually log or update weekly CI/CD build health, linting, and coverage status.
        </p>
      </div>

      {message && (
        <div
          className={`p-4 rounded-lg border text-sm font-medium ${
            message.type === 'success'
              ? 'bg-success/10 border-success/20 text-success'
              : 'bg-danger/10 border-danger/20 text-danger'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Metric Summary Cards */}
      {latestMetric && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-surface p-4 rounded-lg border border-border shadow-sm">
            <p className="text-sm text-muted font-medium">Coverage</p>
            <p className="text-2xl font-bold text-primary">{latestMetric.coverage ?? 0}%</p>
          </div>

          <div className="bg-surface p-4 rounded-lg border border-border shadow-sm">
            <p className="text-sm text-muted font-medium">Commits</p>
            <p className="text-2xl font-bold text-primary">{latestMetric.commits ?? 0}</p>
          </div>

          <div className="bg-surface p-4 rounded-lg border border-border shadow-sm">
            <p className="text-sm text-muted font-medium">Build</p>
            <p
              className={`text-2xl font-bold ${
                latestMetric.buildPass || latestMetric.buildStatus === 'PASS'
                  ? 'text-success'
                  : 'text-danger'
              }`}
            >
              {latestMetric.buildStatus || (latestMetric.buildPass ? 'PASS' : 'FAIL')}
            </p>
          </div>

          <div className="bg-surface p-4 rounded-lg border border-border shadow-sm">
            <p className="text-sm text-muted font-medium">Tests</p>
            <p
              className={`text-2xl font-bold ${
                latestMetric.e2ePass || latestMetric.testStatus === 'PASS'
                  ? 'text-success'
                  : 'text-danger'
              }`}
            >
              {latestMetric.testStatus || (latestMetric.e2ePass ? 'PASS' : 'FAIL')}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Column */}
        <div className="bg-surface p-6 rounded-xl border border-border shadow-sm h-fit">
          <h2 className="text-lg font-semibold text-primary mb-4">Upsert Weekly Metric</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-muted uppercase mb-1">
                Release Week
              </label>
              <input
                type="text"
                required
                placeholder="2026-W32"
                value={week}
                onChange={(e) => setWeek(e.target.value)}
                className="w-full px-3 py-2 border border-border bg-surface text-primary rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>

            <div className="space-y-2 pt-2">
              <label className="block text-xs font-semibold text-muted uppercase">
                Checks Status
              </label>

              <label className="flex items-center gap-2 text-sm text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={buildPass}
                  onChange={(e) => setBuildPass(e.target.checked)}
                  className="rounded text-accent focus:ring-accent"
                />
                Build Passed
              </label>

              <label className="flex items-center gap-2 text-sm text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={lintPass}
                  onChange={(e) => setLintPass(e.target.checked)}
                  className="rounded text-accent focus:ring-accent"
                />
                Lint Passed
              </label>

              <label className="flex items-center gap-2 text-sm text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={e2ePass}
                  onChange={(e) => setE2ePass(e.target.checked)}
                  className="rounded text-accent focus:ring-accent"
                />
                E2E Tests Passed
              </label>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-muted uppercase mb-1">
                  Coverage (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="85.5"
                  value={coverage}
                  onChange={(e) => setCoverage(e.target.value)}
                  className="w-full px-3 py-2 border border-border bg-surface text-primary rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted uppercase mb-1">
                  Commits
                </label>
                <input
                  type="number"
                  placeholder="12"
                  value={commits}
                  onChange={(e) => setCommits(e.target.value)}
                  className="w-full px-3 py-2 border border-border bg-surface text-primary rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-4 bg-accent text-white hover:opacity-90 font-medium py-2 rounded-md text-sm transition-colors disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save Metric'}
            </button>
          </form>
        </div>

        {/* List Column */}
        <div className="lg:col-span-2 bg-surface rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-border">
            <h2 className="text-lg font-semibold text-primary">Recorded Quality History</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface/50 border-b border-border text-xs font-semibold text-muted uppercase">
                  <th className="px-6 py-3">Week</th>
                  <th className="px-6 py-3">Build</th>
                  <th className="px-6 py-3">Lint</th>
                  <th className="px-6 py-3">E2E</th>
                  <th className="px-6 py-3">Coverage</th>
                  <th className="px-6 py-3">Commits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {metrics.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-muted">
                      No records found. Use the form to submit one.
                    </td>
                  </tr>
                ) : (
                  metrics.map((row) => (
                    <tr key={row.id || row.week} className="hover:bg-surface/50 transition-colors">
                      <td className="px-6 py-4 font-medium text-primary">{row.week}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                            row.buildPass
                              ? 'bg-success/15 text-success'
                              : 'bg-danger/15 text-danger'
                          }`}
                        >
                          {row.buildStatus || (row.buildPass ? 'PASS' : 'FAIL')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                            row.lintPass ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger'
                          }`}
                        >
                          {row.lintPass ? 'PASS' : 'FAIL'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                            row.e2ePass ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger'
                          }`}
                        >
                          {row.testStatus || (row.e2ePass ? 'PASS' : 'FAIL')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-primary">
                        {row.coverage !== null ? `${row.coverage}%` : 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-primary">{row.commits ?? '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
