'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface ExecutiveTelemetryPayload {
  eqi: {
    score: number;
    grade: 'EXCELLENT' | 'GOOD' | 'DEGRADED' | 'CRITICAL';
    pillars: {
      availability: number;
      performance: number;
      releaseSafety: number;
      operationalRemediation: number;
      aiReliability: number;
    };
  };
  slo: {
    targetSla: number;
    currentAttainment: number;
    totalBudgetMinutes: number;
    budgetRemainingMinutes: number;
    budgetConsumedPercent: number;
    burnRateFactor: number;
    burnState: 'NOMINAL' | 'ELEVATED' | 'RAPID_BURNDOWN';
  };
  predictions: {
    anomalyRiskIndex: number;
    driftForecast: Array<{
      hour: string;
      projectedP95Ms: number;
      riskOfBreachPercent: number;
    }>;
    proactiveInsights: Array<{
      id: string;
      type: 'HEALTHY' | 'WARNING' | 'OPTIMIZATION';
      message: string;
    }>;
  };
  timestamp: string;
}

export function useExecutiveTelemetry({ intervalMs = 3500 }: { intervalMs?: number } = {}) {
  const [data, setData] = useState<ExecutiveTelemetryPayload | null>(null);
  const [historyEqi, setHistoryEqi] = useState<number[]>([89, 91, 90, 92, 91, 94, 93]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchTelemetry = useCallback(async () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/executive/telemetry', {
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Failed to fetch Executive telemetry');
      const json: ExecutiveTelemetryPayload = await res.json();
      setData(json);
      setHistoryEqi((prev) => [...prev.slice(-19), json.eqi.score]);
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

  return { data, historyEqi, isLoading, isError, refetch: fetchTelemetry };
}
