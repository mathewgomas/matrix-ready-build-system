import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ReviewEscalationJob } from '../../src/jobs/review-escalation.job.js';
import { ReviewEscalationService } from '../../src/services/governance/review-escalation.service.js';

describe('ReviewEscalationJob', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    ReviewEscalationJob.stop();
    ReviewEscalationJob.resetMetrics();
  });

  afterEach(() => {
    ReviewEscalationJob.stop();
  });

  it('executes runSweep, updates metrics, and triggers ReviewEscalationService', async () => {
    const mockResult = {
      breachedCount: 2,
      escalatedCount: 1,
      escalatedIds: ['app-overdue-1'],
    };

    vi.spyOn(ReviewEscalationService, 'processEscalations').mockResolvedValue(mockResult);

    const result = await ReviewEscalationJob.runSweep('system:test-worker');

    expect(result).toEqual(mockResult);
    expect(ReviewEscalationService.processEscalations).toHaveBeenCalledWith({
      actorEmail: 'system:test-worker',
    });

    const metrics = ReviewEscalationJob.getMetrics();
    expect(metrics.totalRuns).toBe(1);
    expect(metrics.totalBreachedDetected).toBe(2);
    expect(metrics.totalEscalatedTriggered).toBe(1);
    expect(metrics.lastRunAt).toBeInstanceOf(Date);
    expect(metrics.lastError).toBeNull();
  });

  it('prevents concurrent sweeps using execution lock', async () => {
    let resolveFirst: (val: any) => void;
    const slowPromise = new Promise((resolve) => {
      resolveFirst = resolve;
    });

    vi.spyOn(ReviewEscalationService, 'processEscalations').mockImplementation(
      () => slowPromise as any
    );

    // Trigger first sweep without awaiting immediately
    const firstSweep = ReviewEscalationJob.runSweep();

    // Trigger concurrent sweep while first is still pending
    const secondSweep = await ReviewEscalationJob.runSweep();

    expect(secondSweep).toEqual({ breachedCount: 0, escalatedCount: 0, escalatedIds: [] });

    // Complete first sweep
    resolveFirst!({ breachedCount: 1, escalatedCount: 1, escalatedIds: ['app-1'] });
    await firstSweep;

    expect(ReviewEscalationService.processEscalations).toHaveBeenCalledTimes(1);
  });

  it('manages timer lifecycle cleanly with start() and stop()', () => {
    vi.useFakeTimers();
    const sweepSpy = vi.spyOn(ReviewEscalationJob, 'runSweep').mockResolvedValue({
      breachedCount: 0,
      escalatedCount: 0,
      escalatedIds: [],
    });

    ReviewEscalationJob.start(5000);

    vi.advanceTimersByTime(5000);
    expect(sweepSpy).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(5000);
    expect(sweepSpy).toHaveBeenCalledTimes(2);

    ReviewEscalationJob.stop();
    vi.advanceTimersByTime(5000);
    expect(sweepSpy).toHaveBeenCalledTimes(2); // No further invocations

    vi.useRealTimers();
  });
});
