'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface HealthTelemetry {
  status: 'ok' | 'degraded' | 'down';
  service: string;
  port: number | string;
  timestamp: string;
  uptime: {
    processSeconds: number;
    systemSeconds: number;
  };
  system: {
    cpuCount: number;
    cpuModel: string;
    loadAverage1m: number;
    memory: {
      totalMb: number;
      usedMb: number;
      freeMb: number;
      usagePercentage: number;
    };
    processMemory: {
      rssMb: number;
      heapUsedMb: number;
      heapTotalMb: number;
    };
  };
  performance: {
    samples: number;
    p50Ms: number;
    p95Ms: number;
    p99Ms: number;
    errorRate5xx: number;
    apdexScore: number;
    totalRequests: number;
  };
}

export interface TelemetryHistory {
  p95: number[];
  errorRate: number[];
  apdex: number[];
  memoryRss: number[];
}

interface UseHealthCheckOptions {
  intervalMs?: number;
  enabled?: boolean;
}

const MAX_HISTORY_POINTS = 20;

export function useHealthCheck({ intervalMs = 3000, enabled = true }: UseHealthCheckOptions = {}) {
  const [data, setData] = useState<HealthTelemetry | null>(null);
  const [history, setHistory] = useState<TelemetryHistory>({
    p95: [42, 45, 40, 48, 52, 47, 49, 44, 48],
    errorRate: [0, 0, 0.01, 0, 0, 0.02, 0, 0],
    apdex: [0.97, 0.98, 0.98, 0.99, 0.96, 0.98, 0.99],
    memoryRss: [65, 68, 70, 72, 69, 74, 75],
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const appendHistory = (newTelemetry: HealthTelemetry) => {
    setHistory((prev) => ({
      p95: [...prev.p95.slice(-(MAX_HISTORY_POINTS - 1)), newTelemetry.performance?.p95Ms ?? 0],
      errorRate: [
        ...prev.errorRate.slice(-(MAX_HISTORY_POINTS - 1)),
        newTelemetry.performance?.errorRate5xx ?? 0,
      ],
      apdex: [
        ...prev.apdex.slice(-(MAX_HISTORY_POINTS - 1)),
        newTelemetry.performance?.apdexScore ?? 1,
      ],
      memoryRss: [
        ...prev.memoryRss.slice(-(MAX_HISTORY_POINTS - 1)),
        newTelemetry.system?.processMemory?.rssMb ?? 0,
      ],
    }));
  };

  const fetchHealth = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/health', {
        signal: controller.signal,
        cache: 'no-store',
      });

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const json: HealthTelemetry = await res.json();
      setData(json);
      appendHistory(json);
      setIsError(false);
      setError(null);
      setLastChecked(new Date());
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setIsError(true);
      setError(err instanceof Error ? err : new Error('Failed to fetch telemetry'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let isMounted = true;

    const runFetch = async () => {
      if (!isMounted) return;
      await fetchHealth();
    };

    void runFetch();

    let timer: ReturnType<typeof setInterval> | undefined;

    if (intervalMs > 0) {
      timer = setInterval(() => {
        void runFetch();
      }, intervalMs);
    }

    return () => {
      isMounted = false;

      if (timer) {
        clearInterval(timer);
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchHealth, enabled, intervalMs]);

  return {
    data,
    history,
    isLoading,
    isError,
    error,
    refetch: fetchHealth,
    lastChecked,
  };
}
