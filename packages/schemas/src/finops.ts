import { z } from 'zod';

export const modelCostBreakdownSchema = z.object({
  provider: z.string(),
  model: z.string(),
  totalTokens: z.number(),
  totalCostUsd: z.number(),
  costPer1kReqs: z.number(),
  tokenSharePct: z.number(),
});

export const tenantProfitabilitySchema = z.object({
  projectId: z.string(),
  projectName: z.string(),
  tokensUsed: z.number(),
  costUsd: z.number(),
  billedUsd: z.number(),
  grossMarginPct: z.number(),
  isAnomalous: z.boolean(),
});

export const finopsOverviewSchema = z.object({
  currentMonthSpendUsd: z.number(),
  projectedMonthSpendUsd: z.number(),
  budgetBurnRate: z.number(), // 1.0 = on budget, >1.0 = over budget
  avgCostPerInferenceUsd: z.number(),
  blendedGrossMarginPct: z.number(),
  activeAnomalies: z.number(),
  models: z.array(modelCostBreakdownSchema),
  tenants: z.array(tenantProfitabilitySchema),
  dailySpendTrajectory: z.array(
    z.object({
      date: z.string(),
      actualSpend: z.number(),
      projectedSpend: z.number(),
    })
  ),
});

export type ModelCostBreakdown = z.infer<typeof modelCostBreakdownSchema>;
export type TenantProfitability = z.infer<typeof tenantProfitabilitySchema>;
export type FinOpsOverview = z.infer<typeof finopsOverviewSchema>;
