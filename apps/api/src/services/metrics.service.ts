import { prisma } from '@repo/database';
import {
  register,
  databaseConnectionStatus,
  experimentVariantWinRate,
  experimentVariantHallucinationRate,
  experimentVariantTokenCost,
} from '../metrics.js';

export async function getPrometheusMetrics(): Promise<string> {
  // 1. Probe database health
  try {
    await prisma.$queryRaw`SELECT 1`;
    databaseConnectionStatus.set(1);
  } catch {
    databaseConnectionStatus.set(0);
  }

  // 2. Refresh experiment gauges
  try {
    const variants = await prisma.experimentVariant.findMany({
      include: {
        experiment: true,
        samples: true,
      },
    });

    for (const v of variants) {
      const labels = { variant_id: v.id, model: v.model };
      const sampleCount = v.samples.length;

      const winRatePct =
        sampleCount === 0
          ? 0
          : (v.samples.filter((s) => s.winScore >= 0.7).length / sampleCount) * 100;

      const avgHallucination =
        sampleCount === 0
          ? 0
          : v.samples.reduce((sum, s) => sum + s.hallucination, 0) / sampleCount;

      const avgTokenCost =
        sampleCount === 0 ? 0 : v.samples.reduce((sum, s) => sum + s.tokenCost, 0) / sampleCount;

      experimentVariantWinRate.set(labels, winRatePct);
      experimentVariantHallucinationRate.set(labels, avgHallucination);
      experimentVariantTokenCost.set(labels, avgTokenCost);
    }
  } catch (err) {
    console.error('[METRICS SERVICE] Failed to update variant gauges:', err);
  }

  return register.metrics();
}
