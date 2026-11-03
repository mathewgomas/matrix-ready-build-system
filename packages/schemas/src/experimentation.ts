import { z } from 'zod';

export const experimentStatusSchema = z.enum(['DRAFT', 'RUNNING', 'CONCLUDED', 'ARCHIVED']);

export const experimentVariantSchema = z.object({
  id: z.string(),
  experimentId: z.string(),
  name: z.string(),
  model: z.string(),
  trafficWeight: z.number().min(0).max(100),
  config: z.record(z.string(), z.unknown()).nullable().optional(),
  sampleCount: z.number().optional(),
  avgLatencyMs: z.number().optional(),
  avgTokenCost: z.number().optional(),
  avgHallucination: z.number().optional(),
  winRatePct: z.number().optional(),
});

export const experimentSampleSchema = z.object({
  id: z.string(),
  experimentId: z.string(),
  variantId: z.string(),
  latencyMs: z.number(),
  tokenCost: z.number(),
  hallucination: z.number(),
  winScore: z.number(),
  createdAt: z.string(),
});

export const experimentSchema = z.object({
  id: z.string(),
  name: z.string(),
  hypothesis: z.string(),
  targetMetric: z.string(),
  status: experimentStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  variants: z.array(experimentVariantSchema).optional(),
});

export const trafficAllocationSchema = z.object({
  variantAllocations: z.array(
    z.object({
      variantId: z.string(),
      trafficWeight: z.number().min(0).max(100),
    })
  ),
});

export const experimentOverviewSchema = z.object({
  activeExperiments: z.number(),
  winningVariants: z.number(),
  avgLift: z.number(),
  tokenSavings: z.number(),
  experiments: z.array(experimentSchema),
});

export type ExperimentStatus = z.infer<typeof experimentStatusSchema>;
export type ExperimentVariant = z.infer<typeof experimentVariantSchema>;
export type ExperimentSample = z.infer<typeof experimentSampleSchema>;
export type Experiment = z.infer<typeof experimentSchema>;
export type TrafficAllocationInput = z.infer<typeof trafficAllocationSchema>;
export type ExperimentOverview = z.infer<typeof experimentOverviewSchema>;
