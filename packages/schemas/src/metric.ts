import { z } from 'zod';

export const metricTypeEnum = z.enum(['COUNTER', 'GAUGE', 'HISTOGRAM']);

export const ingestMetricSchema = z.object({
  projectId: z.string().uuid('Valid project UUID is required'),
  name: z.string().min(1, 'Metric name is required').max(100),
  type: metricTypeEnum.default('GAUGE'),
  value: z.number({ message: 'Numeric metric value is required' }),
  unit: z.string().max(20).optional(),
  tags: z.record(z.string(), z.string()).optional(),
  timestamp: z
    .string()
    .datetime({ offset: true })
    .optional()
    .transform((val) => (val ? new Date(val) : new Date())),
});

export const metricAggregationSchema = z.object({
  projectId: z.string().uuid(),
  name: z.string(),
  interval: z.enum(['1m', '5m', '1h', '1d']).default('1h'),
  aggregation: z.enum(['avg', 'sum', 'min', 'max', 'count']).default('avg'),
  from: z.string().datetime(),
  to: z.string().datetime().optional(),
});

export type IngestMetricInput = z.infer<typeof ingestMetricSchema>;
export type MetricAggregationInput = z.infer<typeof metricAggregationSchema>;
export type MetricType = z.infer<typeof metricTypeEnum>;

// --- QualityOps Telemetry & Dashboard Schemas ---

export const incidentSeverityEnum = z.enum(['SEV-1', 'SEV-2', 'SEV-3']);
export const incidentStatusEnum = z.enum(['INVESTIGATING', 'IDENTIFIED', 'MONITORING', 'RESOLVED']);

export const incidentSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  severity: incidentSeverityEnum,
  status: incidentStatusEnum,
  service: z.string(),
  impactedEndpoints: z.array(z.string()).default([]),
  mttdMinutes: z.number().nonnegative().default(0),
  mttaMinutes: z.number().nonnegative().default(0),
  mttrMinutes: z.number().nonnegative().default(0),
  commander: z.string(),
  createdAt: z.string(),
  resolvedAt: z.string().optional(),
});

export const defectTypeEnum = z.enum(['REGRESSION', 'SECURITY', 'PERFORMANCE', 'FUNCTIONAL']);
export const defectPriorityEnum = z.enum(['P0', 'P1', 'P2']);
export const defectStatusEnum = z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'REOPENED']);

export const defectItemSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  type: defectTypeEnum,
  priority: defectPriorityEnum,
  status: defectStatusEnum,
  escapedToProd: z.boolean().default(false),
  affectedVersion: z.string(),
  assignedTo: z.string(),
  reopenCount: z.number().int().nonnegative().default(0),
  reportedAt: z.string(),
});

export const qualityCenterPayloadSchema = z.object({
  metrics: z.object({
    mttdMinutes: z.number(),
    mttaMinutes: z.number(),
    mttrMinutes: z.number(),
    defectEscapeRate: z.number(),
    bugReopenRate: z.number(),
    activeIncidentsCount: z.number(),
    openDefectsCount: z.number(),
  }),
  incidents: z.array(incidentSchema),
  defects: z.array(defectItemSchema),
});

export const executiveTelemetryPayloadSchema = z.object({
  eqi: z.object({
    score: z.number(),
    grade: z.enum(['EXCELLENT', 'GOOD', 'DEGRADED', 'CRITICAL']),
    pillars: z.object({
      availability: z.number(),
      performance: z.number(),
      releaseSafety: z.number(),
      operationalRemediation: z.number(),
      aiReliability: z.number(),
    }),
  }),
  slo: z.object({
    targetSla: z.number(),
    currentAttainment: z.number(),
    totalBudgetMinutes: z.number(),
    budgetRemainingMinutes: z.number(),
    budgetConsumedPercent: z.number(),
    burnRateFactor: z.number(),
    burnState: z.enum(['NOMINAL', 'ELEVATED', 'RAPID_BURNDOWN']),
  }),
  predictions: z.object({
    anomalyRiskIndex: z.number(),
    driftForecast: z.array(
      z.object({
        hour: z.string(),
        projectedP95Ms: z.number(),
        riskOfBreachPercent: z.number(),
      })
    ),
    proactiveInsights: z.array(
      z.object({
        id: z.string(),
        type: z.enum(['HEALTHY', 'WARNING', 'OPTIMIZATION']),
        message: z.string(),
      })
    ),
  }),
  timestamp: z.string(),
});

export type Incident = z.infer<typeof incidentSchema>;
export type DefectItem = z.infer<typeof defectItemSchema>;
export type QualityCenterPayload = z.infer<typeof qualityCenterPayloadSchema>;
export type ExecutiveTelemetryPayload = z.infer<typeof executiveTelemetryPayloadSchema>;

// --- AI Quality & Inference Telemetry Schemas ---

export const traceInferenceSchema = z.object({
  model: z.string().min(1),
  promptTokens: z.number().int().nonnegative(),
  completionTokens: z.number().int().nonnegative(),
  totalTokens: z.number().int().nonnegative().optional(),
  latencyMs: z.number().int().nonnegative(),
  ttftMs: z.number().int().nonnegative().optional(),
  costUsd: z.number().nonnegative().optional(),
  status: z.enum(['SUCCESS', 'ERROR', 'TIMEOUT']).default('SUCCESS'),
  errorMessage: z.string().optional(),
  evaluations: z
    .object({
      hallucinationScore: z.number().min(0).max(1).optional(),
      groundingScore: z.number().min(0).max(1).optional(),
      toxicityScore: z.number().min(0).max(1).optional(),
    })
    .optional(),
});

export const aiQualitySummarySchema = z.object({
  metrics: z.object({
    totalInferences: z.number(),
    averageLatencyMs: z.number(),
    averageTtftMs: z.number(),
    p95LatencyMs: z.number(),
    totalCostUsd: z.number(),
    errorRate: z.number(),
    groundingAccuracy: z.number(),
    hallucinationRate: z.number(),
  }),
  recentTraces: z.array(
    z.object({
      id: z.string(),
      model: z.string(),
      promptTokens: z.number(),
      completionTokens: z.number(),
      latencyMs: z.number(),
      costUsd: z.number(),
      status: z.string(),
      overallScore: z.number().optional(),
      createdAt: z.string(),
    })
  ),
});

export type TraceInferenceInput = z.infer<typeof traceInferenceSchema>;
export type AiQualitySummary = z.infer<typeof aiQualitySummarySchema>;

// --- Billing & Multi-Tenant Telemetry Schemas ---

export const billingOverviewSchema = z.object({
  plan: z.enum(['FREE', 'PRO', 'ENTERPRISE']),
  spendingLimitUsd: z.number(),
  currentSpendUsd: z.number(),
  spendingProgressPct: z.number(),
  totalTokensUsed: z.number(),
  tokenBudget: z.number(),
  budgetProgressPct: z.number(),
  dailyUsage: z.array(
    z.object({
      date: z.string(),
      tokens: z.number(),
      costUsd: z.number(),
      requests: z.number(),
    })
  ),
  projects: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      slug: z.string(),
      tokensUsed: z.number(),
      costUsd: z.number(),
      tokenBudget: z.number(),
    })
  ),
  invoices: z.array(
    z.object({
      id: z.string(),
      invoiceNumber: z.string(),
      amountUsd: z.number(),
      status: z.enum(['PAID', 'PENDING', 'OVERDUE']),
      period: z.string(),
      paidAt: z.string().optional().nullable(),
    })
  ),
});

export const updateSpendingLimitSchema = z.object({
  spendingLimitUsd: z.number().positive().min(10).max(50000),
});

export type BillingOverview = z.infer<typeof billingOverviewSchema>;
export type UpdateSpendingLimitInput = z.infer<typeof updateSpendingLimitSchema>;
