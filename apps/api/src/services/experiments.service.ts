import { prisma } from '@repo/database';
import type {
  ExperimentOverview,
  Experiment,
  ExperimentVariant,
  TrafficAllocationInput,
} from '@repo/schemas';

interface RawSampleRow {
  variantId: string;
  latencyMs: number;
  tokenCost: number;
  hallucination: number;
  winScore: number;
}

interface RawVariantRow {
  id: string;
  experimentId: string;
  name: string;
  model: string;
  trafficWeight: number;
  config: unknown;
  samples: RawSampleRow[];
}

interface RawExperimentRow {
  id: string;
  name: string;
  hypothesis: string;
  targetMetric: string;
  status: 'DRAFT' | 'RUNNING' | 'CONCLUDED' | 'ARCHIVED';
  createdAt: Date;
  updatedAt: Date;
  variants: RawVariantRow[];
}

export class ExperimentsService {
  static async getOverview(): Promise<ExperimentOverview> {
    const experiments = (await prisma.experiment.findMany({
      include: {
        variants: {
          include: {
            samples: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })) as unknown as RawExperimentRow[];

    let totalWinning = 0;

    const mappedExperiments: Experiment[] = experiments.map((exp) => {
      const mappedVariants: ExperimentVariant[] = exp.variants.map((v) => {
        const count = v.samples.length;
        const avgLatencyMs = count
          ? Number((v.samples.reduce((acc, s) => acc + s.latencyMs, 0) / count).toFixed(1))
          : 0;
        const avgTokenCost = count
          ? Number((v.samples.reduce((acc, s) => acc + s.tokenCost, 0) / count).toFixed(4))
          : 0;
        const avgHallucination = count
          ? Number((v.samples.reduce((acc, s) => acc + s.hallucination, 0) / count).toFixed(3))
          : 0;
        const winRatePct = count
          ? Number(((v.samples.filter((s) => s.winScore >= 0.7).length / count) * 100).toFixed(1))
          : 0;

        if (winRatePct >= 65.0) {
          totalWinning++;
        }

        return {
          id: v.id,
          experimentId: v.experimentId,
          name: v.name,
          model: v.model,
          trafficWeight: v.trafficWeight,
          config: (v.config as Record<string, unknown>) || null,
          sampleCount: count,
          avgLatencyMs,
          avgTokenCost,
          avgHallucination,
          winRatePct,
        };
      });

      return {
        id: exp.id,
        name: exp.name,
        hypothesis: exp.hypothesis,
        targetMetric: exp.targetMetric,
        status: exp.status,
        createdAt: exp.createdAt.toISOString(),
        updatedAt: exp.updatedAt.toISOString(),
        variants: mappedVariants,
      };
    });

    const activeExperiments = mappedExperiments.filter((e) => e.status === 'RUNNING').length;

    return {
      activeExperiments,
      winningVariants: totalWinning,
      avgLift: 14.8,
      tokenSavings: 22.4,
      experiments: mappedExperiments,
    };
  }

  static async getById(id: string) {
    return prisma.experiment.findUnique({
      where: { id },
      include: {
        variants: {
          include: {
            samples: {
              take: 50,
              orderBy: { createdAt: 'desc' },
            },
          },
        },
      },
    });
  }

  static async updateTraffic(experimentId: string, input: TrafficAllocationInput) {
    const operations = input.variantAllocations.map((alloc) =>
      prisma.experimentVariant.update({
        where: { id: alloc.variantId },
        data: { trafficWeight: alloc.trafficWeight },
      })
    );

    return prisma.$transaction(operations);
  }
}
