'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface WebhookEventTrace {
  id: string;
  event: string;
  gateway: 'stripe' | 'paddle' | 'adyen';
  status: 'delivered' | 'retrying' | 'dead_letter';
  attemptCount: number;
  latencyMs: number;
  timestamp: string;
  errorMessage?: string;
}

export interface DunningRecoveryEvent {
  invoiceId: string;
  customerId: string;
  amountUsd: number;
  failureReason: string;
  retryAttempt: number;
  status: 'recovered' | 'in_dunning' | 'churned_exhausted';
  recoveredAtStage?: string;
  timestamp: string;
}

export interface BillingTelemetryPayload {
  metrics: {
    webhookSuccessRate: number;
    webhookDlqCount: number;
    avgWebhookLatencyMs: number;
    paymentRecoveryRate: number;
    totalAtRiskUsd: number;
    totalRecoveredUsd: number;
    unrecoveredUsd: number;
    totalDunningCases: number;
    failureReasonBreakdown: Record<string, number>;
  };
  recentWebhooks: WebhookEventTrace[];
  recentDunningEvents: DunningRecoveryEvent[];
}

export function useBillingTelemetry({ intervalMs = 3500 }: { intervalMs?: number } = {}) {
  const [data, setData] = useState<BillingTelemetryPayload | null>(null);
  const [historyRecovery, setHistoryRecovery] = useState<number[]>([68, 71, 74, 70, 75, 78, 74]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchTelemetry = useCallback(async () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/billing/telemetry', {
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Failed to fetch billing telemetry');
      const json: BillingTelemetryPayload = await res.json();
      setData(json);
      setHistoryRecovery((prev) => [...prev.slice(-19), json.metrics.paymentRecoveryRate]);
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

  return { data, historyRecovery, isLoading, isError, refetch: fetchTelemetry };
}
