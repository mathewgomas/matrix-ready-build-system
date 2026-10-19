import {
  ReviewEscalationService,
  EscalationResult,
} from '../services/governance/review-escalation.service.js';

export interface EscalationJobMetrics {
  totalRuns: number;
  lastRunAt: Date | null;
  lastDurationMs: number;
  totalBreachedDetected: number;
  totalEscalatedTriggered: number;
  lastError: string | null;
}

export class ReviewEscalationJob {
  private static timer: NodeJS.Timeout | null = null;
  private static isRunning = false;

  private static metrics: EscalationJobMetrics = {
    totalRuns: 0,
    lastRunAt: null,
    lastDurationMs: 0,
    totalBreachedDetected: 0,
    totalEscalatedTriggered: 0,
    lastError: null,
  };

  /**
   * Executes a single sweep of the escalation engine.
   * Guarded against concurrent runs with an execution lock.
   */
  static async runSweep(actorEmail = 'system:escalation-worker'): Promise<EscalationResult> {
    if (this.isRunning) {
      return { breachedCount: 0, escalatedCount: 0, escalatedIds: [] };
    }

    this.isRunning = true;
    const start = Date.now();

    try {
      const result = await ReviewEscalationService.processEscalations({
        actorEmail,
      });

      this.metrics.totalRuns++;
      this.metrics.lastRunAt = new Date();
      this.metrics.lastDurationMs = Date.now() - start;
      this.metrics.totalBreachedDetected += result.breachedCount;
      this.metrics.totalEscalatedTriggered += result.escalatedCount;
      this.metrics.lastError = null;

      return result;
    } catch (error: unknown) {
      this.metrics.lastError =
        error instanceof Error ? error.message : 'Unknown escalation job error';

      throw error;
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Starts the recurring background interval timer.
   * Default interval: 15 minutes (900,000 ms).
   */
  static start(intervalMs = 15 * 60 * 1000): void {
    if (this.timer) {
      return;
    }

    this.timer = setInterval(async () => {
      try {
        await this.runSweep();
      } catch (err) {
        console.error('[Escalation Worker] Sweep failure:', err);
      }
    }, intervalMs);

    // Prevent unref if in long-running node server process
    if (this.timer.unref) {
      this.timer.unref();
    }
  }

  /**
   * Stops the background worker timer cleanly (used during server shutdown or tests).
   */
  static stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.isRunning = false;
  }

  /**
   * Returns in-memory operational metrics for the worker.
   */
  static getMetrics(): EscalationJobMetrics {
    return { ...this.metrics };
  }

  /**
   * Resets metrics (used primarily by test suites).
   */
  static resetMetrics(): void {
    this.metrics = {
      totalRuns: 0,
      lastRunAt: null,
      lastDurationMs: 0,
      totalBreachedDetected: 0,
      totalEscalatedTriggered: 0,
      lastError: null,
    };
  }
}
