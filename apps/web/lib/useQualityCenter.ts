'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface Incident {
  id: string;
  title: string;
  severity: 'SEV-1' | 'SEV-2' | 'SEV-3';
  status: 'INVESTIGATING' | 'IDENTIFIED' | 'MONITORING' | 'RESOLVED';
  service: string;
  impactedEndpoints: string[];
  mttdMinutes: number;
  mttaMinutes: number;
  mttrMinutes: number;
  commander: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface DefectItem {
  id: string;
  title: string;
  type: 'REGRESSION' | 'SECURITY' | 'PERFORMANCE' | 'FUNCTIONAL';
  priority: 'P0' | 'P1' | 'P2';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'REOPENED';
  escapedToProd: boolean;
  affectedVersion: string;
  assignedTo: string;
  reopenCount: number;
  reportedAt: string;
}

export interface QualityCenterPayload {
  metrics: {
    mttdMinutes: number;
    mttaMinutes: number;
    mttrMinutes: number;
    defectEscapeRate: number;
    bugReopenRate: number;
    activeIncidentsCount: number;
    openDefectsCount: number;
  };
  incidents: Incident[];
  defects: DefectItem[];
}

export function useQualityCenter({ intervalMs = 4000 }: { intervalMs?: number } = {}) {
  const [data, setData] = useState<QualityCenterPayload | null>(null);
  const [historyMttr, setHistoryMttr] = useState<number[]>([45, 42, 38, 50, 36, 32, 28]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchQualityData = useCallback(async () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/quality/telemetry', {
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Failed to fetch Quality Center data');
      const json: QualityCenterPayload = await res.json();
      setData(json);
      setHistoryMttr((prev) => [...prev.slice(-19), json.metrics.mttrMinutes]);
      setIsError(false);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateIncidentStatus = async (id: string, status: Incident['status']) => {
    try {
      await fetch(`/api/quality/incidents/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      fetchQualityData();
    } catch (err) {
      console.error('Failed to update incident', err);
    }
  };

  const createDefect = async (defect: Partial<DefectItem>) => {
    try {
      await fetch('/api/quality/defects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(defect),
      });
      fetchQualityData();
    } catch (err) {
      console.error('Failed to create defect', err);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const runFetch = async () => {
      if (!isMounted) return;
      await fetchQualityData();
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
  }, [fetchQualityData, intervalMs]);

  return {
    data,
    historyMttr,
    isLoading,
    isError,
    refetch: fetchQualityData,
    updateIncidentStatus,
    createDefect,
  };
}
