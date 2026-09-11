'use client';

import React, { useEffect, useState } from 'react';
import type { GovernancePolicy, PromptReview, ComplianceViolation } from '@repo/schemas';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface DashboardMetrics {
  complianceScorePct: number;
  piiViolationsCount: number;
  activePoliciesCount: number;
  flaggedPromptsCount: number;
}

interface AuditRecord {
  id: string;
  framework: string;
  score: number;
  findings: string;
  generatedAt?: string;
  createdAt?: string;
}

interface AutomationStatus {
  active: boolean;
  lastRun: {
    timestamp: string;
    frameworksAudited: string[];
    staleReviewsFlagged: number;
    metricsRecorded: number;
    durationMs: number;
  } | null;
}

type ComplianceFramework = 'SOC2' | 'GDPR' | 'HIPAA' | 'NIST_AI_RMF' | 'ISO27001';
type ExportFormat = 'json' | 'csv' | 'markdown';

export default function GovernanceDashboardPage() {
  const [policies, setPolicies] = useState<GovernancePolicy[]>([]);
  const [reviews, setReviews] = useState<PromptReview[]>([]);
  const [violations, setViolations] = useState<ComplianceViolation[]>([]);
  const [audits, setAudits] = useState<AuditRecord[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    complianceScorePct: 98,
    piiViolationsCount: 0,
    activePoliciesCount: 0,
    flaggedPromptsCount: 0,
  });
  const [automationStatus, setAutomationStatus] = useState<AutomationStatus | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [sweepNotice, setSweepNotice] = useState<string | null>(null);
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);
  const [isSweeping, setIsSweeping] = useState<boolean>(false);
  const [refreshKey, setRefreshKey] = useState<number>(0);

  // Audit generator state
  const [selectedFramework, setSelectedFramework] = useState<ComplianceFramework>('SOC2');
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('markdown');
  const [isGeneratingAudit, setIsGeneratingAudit] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        const [policiesRes, reviewsRes, violationsRes, countsRes, auditsRes, autoRes] =
          await Promise.all([
            fetch(`${API_BASE}/api/governance/policies`),
            fetch(`${API_BASE}/api/governance/reviews/pending`),
            fetch(`${API_BASE}/api/governance/violations`),
            fetch(`${API_BASE}/api/governance/violations/counts`),
            fetch(`${API_BASE}/api/governance/audits`),
            fetch(`${API_BASE}/api/governance/automation/status`),
          ]);

        if (!policiesRes.ok || !reviewsRes.ok || !violationsRes.ok) {
          throw new Error('Failed to retrieve governance data feeds');
        }

        const policiesData = await policiesRes.json();
        const reviewsData = await reviewsRes.json();
        const violationsData = await violationsRes.json();
        const countsData = countsRes.ok ? await countsRes.json() : [];
        const auditsData = auditsRes.ok ? await auditsRes.json() : [];
        const autoData = autoRes.ok ? await autoRes.json() : null;

        if (!isMounted) return;

        const rawPolicies: GovernancePolicy[] = Array.isArray(policiesData)
          ? policiesData
          : (policiesData.data ?? []);
        const rawReviews: PromptReview[] = Array.isArray(reviewsData)
          ? reviewsData
          : (reviewsData.data ?? []);
        const rawViolations: ComplianceViolation[] = Array.isArray(violationsData)
          ? violationsData
          : (violationsData.data ?? []);
        const rawAudits: AuditRecord[] = Array.isArray(auditsData)
          ? auditsData
          : (auditsData.data ?? []);

        setPolicies(rawPolicies);
        setReviews(rawReviews);
        setViolations(rawViolations);
        setAudits(rawAudits);
        if (autoData) {
          setAutomationStatus(autoData);
        }

        const totalViolations = Array.isArray(countsData)
          ? countsData.reduce(
              (acc: number, cur: { _count?: { id?: number } }) => acc + (cur._count?.id || 0),
              0
            )
          : rawViolations.length;

        const activePolicies = rawPolicies.filter((p) => p.isEnabled).length;

        setMetrics({
          complianceScorePct: Math.max(70, 100 - totalViolations * 2),
          piiViolationsCount: totalViolations,
          activePoliciesCount: activePolicies,
          flaggedPromptsCount: rawReviews.length,
        });
        setError(null);
      } catch (err: unknown) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Unknown telemetry error');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadData();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  const handleRefresh = () => {
    setLoading(true);
    setRefreshKey((prev) => prev + 1);
  };

  const handleTriggerManualSweep = async () => {
    try {
      setIsSweeping(true);
      setError(null);
      setSweepNotice(null);

      const res = await fetch(`${API_BASE}/api/governance/automation/run`, {
        method: 'POST',
      });

      if (!res.ok) throw new Error('Compliance automation sweep failed');
      const data = await res.json();
      const sweep = data.result;

      setSweepNotice(
        `Sweep completed in ${sweep.durationMs}ms: ${sweep.frameworksAudited.length} frameworks audited, ${sweep.staleReviewsFlagged} SLA breaches flagged, ${sweep.metricsRecorded} metric points saved.`
      );
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Sweep execution error');
    } finally {
      setIsSweeping(false);
    }
  };

  const handleReview = async (id: string, action: 'approve' | 'reject') => {
    try {
      setActionInProgress(id);
      const res = await fetch(`${API_BASE}/api/governance/reviews/${id}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewerEmail: 'auditor@demo.com' }),
      });

      if (!res.ok) throw new Error(`Failed to ${action} prompt review`);
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setActionInProgress(null);
    }
  };

  const handleTogglePolicy = async (policy: GovernancePolicy) => {
    try {
      setActionInProgress(policy.id);
      const res = await fetch(`${API_BASE}/api/governance/policies/${policy.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...policy, isEnabled: !policy.isEnabled }),
      });

      if (!res.ok) throw new Error('Failed to update policy status');
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to update policy');
    } finally {
      setActionInProgress(null);
    }
  };

  const handleGenerateAndExportReport = async () => {
    try {
      setIsGeneratingAudit(true);
      setError(null);

      const genRes = await fetch(`${API_BASE}/api/governance/audits/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ framework: selectedFramework }),
      });

      if (!genRes.ok) throw new Error('Failed to generate audit report on server');
      const generatedReport = await genRes.json();

      let fileContent: string;
      let extension = 'txt';
      let mimeType = 'text/plain';

      if (selectedFormat === 'json') {
        fileContent = JSON.stringify(generatedReport, null, 2);
        extension = 'json';
        mimeType = 'application/json';
      } else if (selectedFormat === 'csv') {
        const rows = [
          ['Framework', generatedReport.framework || selectedFramework],
          ['GeneratedAt', generatedReport.generatedAt || new Date().toISOString()],
          [
            'Overall Score',
            (generatedReport.overallScore ?? generatedReport.score ?? 100).toString(),
          ],
          [
            'Findings',
            `"${Array.isArray(generatedReport.findings) ? generatedReport.findings.join('; ') : generatedReport.findings}"`,
          ],
        ];
        fileContent = rows.map((r) => r.join(',')).join('\n');
        extension = 'csv';
        mimeType = 'text/csv';
      } else {
        const findingsList = Array.isArray(generatedReport.findings)
          ? generatedReport.findings.map((f: string) => `- ${f}`).join('\n')
          : `- ${generatedReport.findings}`;

        fileContent = [
          `# Compliance Audit Report: ${selectedFramework}`,
          `**Generated At:** ${generatedReport.generatedAt || new Date().toISOString()}  `,
          `**Score:** ${generatedReport.overallScore ?? generatedReport.score ?? 100} / 100`,
          '',
          '## Findings & Observations',
          findingsList,
        ].join('\n');
        extension = 'md';
        mimeType = 'text/markdown';
      }

      const blob = new Blob([fileContent], { type: mimeType });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `audit-${selectedFramework.toLowerCase()}-${Date.now()}.${extension}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Audit generation failed');
    } finally {
      setIsGeneratingAudit(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              Enterprise Trust &amp; Guardrails
            </span>
            {automationStatus && (
              <span
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-mono border ${
                  automationStatus.active
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    automationStatus.active ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                  }`}
                />
                Scheduler: {automationStatus.active ? 'Active (6h)' : 'Idle'}
              </span>
            )}
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            AI Governance &amp; Compliance
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time PII redaction, prompt risk inspection, model restriction guardrails, and audit
            trails
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handleTriggerManualSweep()}
            disabled={isSweeping || loading}
            className="px-3.5 py-2 rounded-lg bg-indigo-600/20 border border-indigo-500/40 hover:bg-indigo-600/30 text-indigo-300 text-xs font-semibold transition flex items-center gap-2 disabled:opacity-50"
          >
            <span>⚡</span> {isSweeping ? 'Sweeping Controls...' : 'Trigger Compliance Sweep'}
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || isSweeping}
            className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition flex items-center gap-2"
          >
            <span>🔄</span> {loading ? 'Refreshing...' : 'Refresh Telemetry'}
          </button>
        </div>
      </div>

      {sweepNotice && (
        <div className="p-4 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-sm flex items-center justify-between">
          <span>{sweepNotice}</span>
          <button
            type="button"
            onClick={() => setSweepNotice(null)}
            className="text-indigo-400 hover:text-indigo-200 text-xs font-semibold ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          Telemetry Error: {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Compliance Score</span>
          <div className="text-2xl font-extrabold text-emerald-400">
            {metrics.complianceScorePct}%
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Enterprise Baseline: Above 95%
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">PII Interceptions</span>
          <div className="text-2xl font-extrabold text-sky-400">{metrics.piiViolationsCount}</div>
          <span className="text-[11px] text-slate-500 mt-1 block">Masked at Gateway</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Active Policies</span>
          <div className="text-2xl font-extrabold text-indigo-400">
            {metrics.activePoliciesCount}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Real-time Enforcement</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <span className="text-xs text-slate-400 block mb-1">Flagged for Review</span>
          <div className="text-2xl font-extrabold text-amber-400">
            {metrics.flaggedPromptsCount}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Pending Human Review</span>
        </div>
      </div>

      {/* Audit Report Generation & Export Panel */}
      <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold text-slate-200 text-sm">
              Automated Audit Report &amp; Evidence Export
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Compile policies, violations, and human-in-the-loop decisions into compliance
              packages.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedFramework}
              onChange={(e) => setSelectedFramework(e.target.value as ComplianceFramework)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 font-mono focus:outline-none focus:border-indigo-500"
            >
              <option value="SOC2">SOC2 Type II</option>
              <option value="GDPR">GDPR AI Guardrails</option>
              <option value="HIPAA">HIPAA Security Rule</option>
              <option value="NIST_AI_RMF">NIST AI RMF 1.0</option>
              <option value="ISO27001">ISO/IEC 27001</option>
            </select>

            <select
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value as ExportFormat)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 font-mono focus:outline-none focus:border-indigo-500"
            >
              <option value="markdown">Markdown (.md)</option>
              <option value="json">JSON (.json)</option>
              <option value="csv">CSV (.csv)</option>
            </select>

            <button
              type="button"
              onClick={() => void handleGenerateAndExportReport()}
              disabled={isGeneratingAudit}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition flex items-center gap-2 disabled:opacity-50"
            >
              <span>📄</span>{' '}
              {isGeneratingAudit ? 'Compiling Audit...' : 'Generate & Export Report'}
            </button>
          </div>
        </div>

        {audits.length > 0 && (
          <div className="pt-2 border-t border-slate-800/60">
            <span className="text-[11px] font-semibold text-slate-400 block mb-2">
              Recent Audit Snapshots
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {audits.slice(0, 3).map((a) => (
                <div
                  key={a.id}
                  className="p-2.5 rounded bg-slate-950/70 border border-slate-800/80 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-semibold text-white">{a.framework}</span>
                    <span className="text-[10px] text-slate-500 block">
                      {a.generatedAt ? new Date(a.generatedAt).toLocaleDateString() : 'Recent'}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      a.score >= 90
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    {a.score}/100
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Active Policies & Prompt Inspection Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Governance Policies */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80 flex justify-between items-center">
            <h2 className="font-semibold text-slate-200 text-sm">Active Governance Policies</h2>
            <span className="text-xs text-slate-400">{policies.length} total</span>
          </div>
          <div className="p-4 space-y-3">
            {policies.length === 0 && !loading && (
              <p className="text-xs text-slate-500 text-center py-6">
                No governance policies defined.
              </p>
            )}
            {policies.map((pol: GovernancePolicy) => (
              <div
                key={pol.id}
                className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800/80 flex items-center justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">{pol.name}</span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                      {pol.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">{pol.description}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0 ml-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    {pol.action}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleTogglePolicy(pol)}
                    disabled={actionInProgress === pol.id}
                    className={`px-2 py-1 rounded text-[10px] font-semibold border transition ${
                      pol.isEnabled
                        ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                        : 'bg-slate-900 border-slate-800 text-slate-500 hover:bg-slate-800'
                    }`}
                  >
                    {pol.isEnabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Prompt Inspection & Risk Queue */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80 flex justify-between items-center">
            <h2 className="font-semibold text-slate-200 text-sm">Prompt Review &amp; Risk Queue</h2>
            <span className="text-xs text-amber-400 font-semibold">{reviews.length} pending</span>
          </div>
          <div className="p-4 space-y-3">
            {reviews.length === 0 && !loading && (
              <p className="text-xs text-slate-500 text-center py-6">
                All clear! No prompts pending review.
              </p>
            )}
            {reviews.map((rev: PromptReview) => (
              <div
                key={rev.id}
                className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800/80 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300 font-mono">
                    Model: {rev.modelRequested}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      rev.riskScore > 50
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    }`}
                  >
                    Risk Score: {rev.riskScore}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{rev.promptPreview}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-amber-400 font-mono">
                    PII: {rev.piiTypes || 'None'}
                  </span>
                  {rev.status === 'FLAGGED' ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleReview(rev.id, 'approve')}
                        disabled={actionInProgress === rev.id}
                        className="px-2.5 py-1 rounded bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 text-[11px] font-semibold transition"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleReview(rev.id, 'reject')}
                        disabled={actionInProgress === rev.id}
                        className="px-2.5 py-1 rounded bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 text-[11px] font-semibold transition"
                      >
                        Reject
                      </button>
                    </div>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-500">{rev.status}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Compliance Violations Table */}
      <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80">
          <h2 className="font-semibold text-slate-200 text-sm">
            Recent Policy Violations &amp; Audit Mitigations
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/60 text-slate-400 uppercase font-mono text-[10px] tracking-wider border-b border-slate-800/80">
              <tr>
                <th className="py-3 px-4">Policy</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Violation Type</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {violations.length === 0 && !loading && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500 text-xs">
                    No violations recorded. System is healthy.
                  </td>
                </tr>
              )}
              {violations.map((v: ComplianceViolation) => (
                <tr key={v.id} className="hover:bg-slate-800/30 transition">
                  <td className="py-3 px-4 font-medium text-white">{v.policyName}</td>
                  <td className="py-3 px-4 font-mono text-slate-400">{v.actorEmail}</td>
                  <td className="py-3 px-4 font-mono text-amber-400">{v.violationType}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        v.severity === 'CRITICAL'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {v.severity}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-400">{v.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
