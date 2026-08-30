'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface AIInferenceTrace {
  id: string;
  timestamp: string;
  model: 'gpt-4o' | 'claude-3-5-sonnet' | 'llama-3-70b' | 'mistral-large';
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  timeToFirstTokenMs: number;
  totalDurationMs: number;
  tokensPerSecond: number;
  costUsd: number;
  guardrailTripped: boolean;
  guardrailReason?: string;
  hallucinationFlagged: boolean;
  fallbackTriggered: boolean;
  status: 'completed' | 'fallback' | 'guardrail_blocked' | 'error';
}

export interface AITelemetryPayload {
  metrics: {
    totalInferences: number;
    avgTtftMs: number;
    p95TtftMs: number;
    guardrailTripRate: number;
    hallucinationRate: number;
    fallbackRate: number;
    totalTokensBurned: number;
    totalCostUsd: number;
    avgThroughputTps: number;
  };
  recentTraces: AIInferenceTrace[];
}

export function useAITelemetry({ intervalMs = 3000 }: { intervalMs?: number } = {}) {
  const [data, setData] = useState<AITelemetryPayload | null>(null);
  const [historyTtft, setHistoryTtft] = useState<number[]>([210, 240, 190, 310, 280, 230, 260]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchTelemetry = useCallback(async () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/ai/telemetry', {
        signal: controller.signal,
        cache: 'no-store',
      });

      if (!res.ok) throw new Error('Failed to fetch AI telemetry');
      const json: AITelemetryPayload = await res.json();

      setData(json);
      setHistoryTtft((prev) => [...prev.slice(-19), json.metrics.p95TtftMs]);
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

  return { data, historyTtft, isLoading, isError, refetch: fetchTelemetry };
}
