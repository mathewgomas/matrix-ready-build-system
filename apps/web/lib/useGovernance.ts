'use client';

import { useState, useEffect, useCallback } from 'react';
import type { GovernancePolicy, PromptReview, ComplianceViolation } from '@repo/schemas';
import {
  getGovernancePolicies,
  getGovernancePendingReviews,
  getGovernanceViolations,
  getGovernanceViolationCounts,
  getGovernanceAudits,
  getGovernanceAutomationStatus,
  getGovernanceAuditEvents,
  updateGovernancePolicy,
  decideGovernanceReview,
  triggerGovernanceSweep,
} from './api';

export interface DashboardMetrics {
  complianceScorePct: number;
  piiViolationsCount: number;
  activePoliciesCount: number;
  flaggedPromptsCount: number;
}

export interface AuditRecord {
  id: string;
  framework: string;
  score: number;
  findings: string;
  generatedAt?: string;
  createdAt?: string;
}

export interface AutomationStatus {
  active: boolean;
  lastRun: {
    timestamp: string;
    frameworksAudited: string[];
    staleReviewsFlagged: number;
    metricsRecorded: number;
    durationMs: number;
  } | null;
}

export interface AuditEventItem {
  id: string;
  orgId: string;
  actorEmail: string;
  action: string;
  resource: string;
  metadata?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

export function useGovernance() {
  const [policies, setPolicies] = useState<GovernancePolicy[]>([]);
  const [reviews, setReviews] = useState<PromptReview[]>([]);
  const [violations, setViolations] = useState<ComplianceViolation[]>([]);
  const [audits, setAudits] = useState<AuditRecord[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventItem[]>([]);
  const [auditMeta, setAuditMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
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

  // Filters
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [actionFilter, setActionFilter] = useState<string>('ALL');
  const [auditPage, setAuditPage] = useState<number>(1);

  const fetchData = useCallback(
    async (showLoading = true) => {
      try {
        if (showLoading) {
          setLoading(true);
        }
        setError(null);

        const [
          policiesData,
          reviewsData,
          violationsData,
          countsData,
          auditsData,
          autoData,
          auditEventsRes,
        ] = await Promise.all([
          getGovernancePolicies(),
          getGovernancePendingReviews(),
          getGovernanceViolations({ severity: severityFilter }),
          getGovernanceViolationCounts(),
          getGovernanceAudits(),
          getGovernanceAutomationStatus().catch(() => null),
          getGovernanceAuditEvents({ action: actionFilter, page: auditPage, limit: 10 }).catch(
            () => ({
              events: [],
              meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
            })
          ),
        ]);

        const rawPolicies: GovernancePolicy[] = Array.isArray(policiesData)
          ? policiesData
          : (policiesData?.data ?? []);
        const rawReviews: PromptReview[] = Array.isArray(reviewsData)
          ? reviewsData
          : (reviewsData?.data ?? []);
        const rawViolations: ComplianceViolation[] = Array.isArray(violationsData)
          ? violationsData
          : (violationsData?.data ?? []);
        const rawAudits: AuditRecord[] = Array.isArray(auditsData)
          ? auditsData
          : (auditsData?.data ?? []);

        setPolicies(rawPolicies);
        setReviews(rawReviews);
        setViolations(rawViolations);
        setAudits(rawAudits);
        if (autoData) setAutomationStatus(autoData);

        if (auditEventsRes) {
          setAuditEvents(auditEventsRes.events || []);
          if (auditEventsRes.meta) setAuditMeta(auditEventsRes.meta);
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
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unknown telemetry error');
      } finally {
        setLoading(false);
      }
    },
    [severityFilter, actionFilter, auditPage]
  );

  useEffect(() => {
    let isCancelled = false;

    const run = async () => {
      if (!isCancelled) {
        await fetchData(false);
      }
    };

    void run();

    return () => {
      isCancelled = true;
    };
  }, [fetchData]);

  const refresh = useCallback(async () => {
    await fetchData(true);
  }, [fetchData]);

  const togglePolicy = async (policy: GovernancePolicy) => {
    try {
      setActionInProgress(policy.id);
      await updateGovernancePolicy(policy.id, { ...policy, isEnabled: !policy.isEnabled });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update policy');
    } finally {
      setActionInProgress(null);
    }
  };

  const reviewPrompt = async (id: string, action: 'approve' | 'reject') => {
    try {
      setActionInProgress(id);
      await decideGovernanceReview(id, action);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review action failed');
    } finally {
      setActionInProgress(null);
    }
  };

  const runSweep = async () => {
    try {
      setIsSweeping(true);
      setError(null);
      setSweepNotice(null);
      const res = await triggerGovernanceSweep();
      const sweep = res.result;
      setSweepNotice(
        `Sweep completed in ${sweep.durationMs}ms: ${sweep.frameworksAudited.length} frameworks audited, ${sweep.staleReviewsFlagged} SLA breaches flagged, ${sweep.metricsRecorded} metric points saved.`
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sweep execution error');
    } finally {
      setIsSweeping(false);
    }
  };

  return {
    policies,
    reviews,
    violations,
    audits,
    auditEvents,
    auditMeta,
    metrics,
    automationStatus,
    loading,
    error,
    sweepNotice,
    setSweepNotice,
    actionInProgress,
    isSweeping,
    refresh,
    togglePolicy,
    reviewPrompt,
    runSweep,
    severityFilter,
    setSeverityFilter,
    actionFilter,
    setActionFilter,
    auditPage,
    setAuditPage,
  };
}
