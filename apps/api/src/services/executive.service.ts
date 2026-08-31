import { prisma } from '@repo/database';
import type { ExecutiveTelemetryPayload } from '@repo/schemas';

export class ExecutiveService {
  static async getLatestTelemetry(): Promise<ExecutiveTelemetryPayload> {
    const latestSnapshot = await prisma.executiveSnapshot.findFirst({
      orderBy: { createdAt: 'desc' },
    });

    if (latestSnapshot) {
      return {
        eqi: {
          score: latestSnapshot.eqiScore,
          grade: latestSnapshot.eqiGrade as 'EXCELLENT' | 'GOOD' | 'DEGRADED' | 'CRITICAL',
          pillars: {
            availability: latestSnapshot.availabilityScore,
            performance: latestSnapshot.performanceScore,
            releaseSafety: latestSnapshot.releaseSafetyScore,
            operationalRemediation: latestSnapshot.remediationScore,
            aiReliability: latestSnapshot.aiReliabilityScore,
          },
        },
        slo: {
          targetSla: latestSnapshot.targetSla,
          currentAttainment: latestSnapshot.currentAttainment,
          totalBudgetMinutes: latestSnapshot.totalBudgetMinutes,
          budgetRemainingMinutes: latestSnapshot.budgetRemainingMinutes,
          budgetConsumedPercent: Number(
            (
              ((latestSnapshot.totalBudgetMinutes - latestSnapshot.budgetRemainingMinutes) /
                latestSnapshot.totalBudgetMinutes) *
              100
            ).toFixed(1)
          ),
          burnRateFactor: latestSnapshot.burnRateFactor,
          burnState: latestSnapshot.burnState as 'NOMINAL' | 'ELEVATED' | 'RAPID_BURNDOWN',
        },
        predictions: {
          anomalyRiskIndex: 12,
          driftForecast: [
            { hour: '+1h', projectedP95Ms: 145, riskOfBreachPercent: 4 },
            { hour: '+2h', projectedP95Ms: 152, riskOfBreachPercent: 7 },
            { hour: '+4h', projectedP95Ms: 160, riskOfBreachPercent: 12 },
            { hour: '+8h', projectedP95Ms: 142, riskOfBreachPercent: 2 },
          ],
          proactiveInsights: [
            {
              id: 'ins-1',
              type: 'HEALTHY',
              message: 'Database query latencies within expected SLA boundaries.',
            },
            {
              id: 'ins-2',
              type: 'OPTIMIZATION',
              message: 'Auto-scaling threshold can be relaxed by 15% to optimize cloud spend.',
            },
          ],
        },
        timestamp: latestSnapshot.createdAt.toISOString(),
      };
    }

    // Fallback baseline metrics if database is fresh
    return {
      eqi: {
        score: 94.2,
        grade: 'EXCELLENT',
        pillars: {
          availability: 99.98,
          performance: 92.4,
          releaseSafety: 96.1,
          operationalRemediation: 91.5,
          aiReliability: 95.8,
        },
      },
      slo: {
        targetSla: 99.9,
        currentAttainment: 99.95,
        totalBudgetMinutes: 43.2,
        budgetRemainingMinutes: 38.6,
        budgetConsumedPercent: 10.6,
        burnRateFactor: 0.85,
        burnState: 'NOMINAL',
      },
      predictions: {
        anomalyRiskIndex: 8,
        driftForecast: [
          { hour: '+1h', projectedP95Ms: 135, riskOfBreachPercent: 2 },
          { hour: '+2h', projectedP95Ms: 140, riskOfBreachPercent: 4 },
          { hour: '+4h', projectedP95Ms: 138, riskOfBreachPercent: 3 },
          { hour: '+8h', projectedP95Ms: 132, riskOfBreachPercent: 1 },
        ],
        proactiveInsights: [
          {
            id: 'ins-1',
            type: 'HEALTHY',
            message: 'All core microservices operating within target latency envelopes.',
          },
        ],
      },
      timestamp: new Date().toISOString(),
    };
  }
}
