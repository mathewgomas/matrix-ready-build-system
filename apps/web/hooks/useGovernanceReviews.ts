import { useState, useCallback, useEffect } from 'react';
import {
  fetchPendingReviews,
  fetchReviewMetrics,
  QueueItem,
  ReviewMetrics,
} from '@/lib/api/governance-reviews';

export function useGovernanceReviews() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [metrics, setMetrics] = useState<ReviewMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [queueData, metricsData] = await Promise.all([
        fetchPendingReviews(),
        fetchReviewMetrics(),
      ]);
      setQueue(queueData ?? []);
      setMetrics(metricsData ?? null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error loading review queue';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    async function init() {
      try {
        const [queueData, metricsData] = await Promise.all([
          fetchPendingReviews(),
          fetchReviewMetrics(),
        ]);
        if (!ignore) {
          setQueue(queueData ?? []);
          setMetrics(metricsData ?? null);
          setError(null);
        }
      } catch (err: unknown) {
        if (!ignore) {
          const message = err instanceof Error ? err.message : 'Error loading review queue';
          setError(message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    void init();
    return () => {
      ignore = true;
    };
  }, []);

  return { queue, metrics, loading, error, reload, setQueue };
}
