'use client';

import { useState, useEffect, useCallback } from 'react';
import type {
  GovernancePolicy,
  PromptReview,
  ComplianceViolation,
  DashboardMetrics,
  AuditRecord,
  AutomationStatus,
  AuditEventItem,
} from '../types/governance';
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

const DEFAULT_AUDIT_META = { page: 1, limit: 10, total: 0, totalPages: 0 };

export function useGovernance() {
  const [policies, setPolicies] = useState<GovernancePolicy[]>([]);
  const [reviews, setReviews] = useState<PromptReview[]>([]);
  const [violations, setViolations] = useState<ComplianceViolation[]>([]);
  const [audits, setAudits] = useState<AuditRecord[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventItem[]>([]);
  const [auditMeta, setAuditMeta] = useState(DEFAULT_AUDIT_META);
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    complianceScorePct: 98,
    piiViolationsCount: 0,
    activePoliciesCount: 0,
    flaggedPromptsCount: 0,
  });
  const [automationStatus, setAutomationStatus] = useState<AutomationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [auditPage, setAuditPage] = useState(1);
  const [auditLimit, setAuditLimit] = useState(10);

  const fetchData = useCallback(
    async (isSilent = false) => {
      if (!isSilent) setLoading(true);
      try {
        const [
          policiesRes,
          reviewsRes,
          violationsRes,
          countsRes,
          auditsRes,
          automationRes,
          auditEventsRes,
        ] = await Promise.all([
          getGovernancePolicies(),
          getGovernancePendingReviews(),
          getGovernanceViolations({ severity: severityFilter }),
          getGovernanceViolationCounts().catch(() => ({ total: 0, piiViolations: 0 })),
          getGovernanceAudits(),
          getGovernanceAutomationStatus().catch(() => null),
          getGovernanceAuditEvents({
            action: actionFilter,
            page: auditPage,
            limit: auditLimit,
          }).catch(() => ({
            events: [],
            meta: { page: 1, limit: auditLimit, total: 0, totalPages: 0 },
          })),
        ]);

        setPolicies(policiesRes || []);
        setReviews(reviewsRes || []);
        setViolations(violationsRes || []);
        setAudits(auditsRes || []);
        setAutomationStatus(automationRes);
        setAuditEvents(auditEventsRes?.events || []);

        const rawMeta = auditEventsRes?.meta;
        setAuditMeta({
          page: rawMeta?.page ?? auditPage,
          limit: rawMeta?.limit ?? auditLimit,
          total: rawMeta?.total ?? 0,
          totalPages: rawMeta?.totalPages ?? 0,
        });

        const activePolicies = (policiesRes || []).filter(
          (p: GovernancePolicy) => p.isEnabled
        ).length;
        const piiCount = countsRes?.piiViolations ?? 0;
        const flaggedCount = (reviewsRes || []).length;
        const baseScore = Math.max(70, 100 - (countsRes?.total ?? 0) * 2 - flaggedCount * 3);

        setMetrics({
          complianceScorePct: baseScore,
          piiViolationsCount: piiCount,
          activePoliciesCount: activePolicies,
          flaggedPromptsCount: flaggedCount,
        });
        setError(null);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to fetch governance data');
      } finally {
        if (!isSilent) setLoading(false);
      }
    },
    [severityFilter, actionFilter, auditPage, auditLimit]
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

  const togglePolicy = async (policy: GovernancePolicy) => {
    await updateGovernancePolicy(policy.id, { isEnabled: !policy.isEnabled });
    await fetchData(true);
  };

  const handleReviewAction = async (id: string, action: 'approve' | 'reject') => {
    await decideGovernanceReview(id, action);
    await fetchData(true);
  };

  const runAutomationSweep = async () => {
    const res = await triggerGovernanceSweep();
    await fetchData(true);
    return res;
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
    severityFilter,
    setSeverityFilter,
    actionFilter,
    setActionFilter,
    auditPage,
    setAuditPage,
    auditLimit,
    setAuditLimit,
    refresh: () => fetchData(false),
    togglePolicy,
    handleReviewAction,
    runAutomationSweep,
  };
}
