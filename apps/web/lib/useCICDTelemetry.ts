'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface BuildPipelineRun {
  id: string;
  commitHash: string;
  branch: string;
  author: string;
  provider: 'github-actions' | 'gitlab-ci' | 'argocd';
  status: 'success' | 'failed' | 'running';
  durationSeconds: number;
  totalTests: number;
  failedTests: number;
  flakyTestsDetected: number;
  coveragePercentage: number;
  coverageDelta: number;
  linesChanged: number;
  deploymentRiskScore: number;
  riskTier: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  timestamp: string;
}

export interface FlakyTestCase {
  testId: string;
  testFile: string;
  suite: string;
  failureRate: number;
  lastFlakedAt: string;
  associatedPulls: number;
}

export interface CICDTelemetryPayload {
  metrics: {
    buildSuccessRate: number;
    meanTimeToBuildMinutes: number;
    flakinessIndex: number;
    avgDeploymentRiskScore: number;
    codeCoveragePercentage: number;
    totalPipelinesMonitored: number;
  };
  flakyTests: FlakyTestCase[];
  recentBuilds: BuildPipelineRun[];
}

export function useCICDTelemetry({ intervalMs = 3500 }: { intervalMs?: number } = {}) {
  const [data, setData] = useState<CICDTelemetryPayload | null>(null);
  const [historyRisk, setHistoryRisk] = useState<number[]>([25, 28, 22, 35, 42, 30, 26]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchTelemetry = useCallback(async () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/cicd/telemetry', {
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Failed to fetch CI/CD telemetry');
      const json: CICDTelemetryPayload = await res.json();
      setData(json);
      setHistoryRisk((prev) => [...prev.slice(-19), json.metrics.avgDeploymentRiskScore]);
      setIsError(false);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const runFetch = async () => {
      if (!isMounted) return;
      await fetchTelemetry();
    };

    void runFetch();

    const timer = setInterval(() => {
      void runFetch();
    }, intervalMs);

    return () => {
      isMounted = false;
      clearInterval(timer);

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchTelemetry, intervalMs]);

  return { data, historyRisk, isLoading, isError, refetch: fetchTelemetry };
}
