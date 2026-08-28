import { z } from 'zod';

export const metricTypeEnum = z.enum(['COUNTER', 'GAUGE', 'HISTOGRAM']);

export const ingestMetricSchema = z.object({
  projectId: z.string().uuid('Valid project UUID is required'),
  name: z.string().min(1, 'Metric name is required').max(100),
  type: metricTypeEnum.default('GAUGE'),
  value: z.number({ required_error: 'Numeric metric value is required' }),
  unit: z.string().max(20).optional(),
  tags: z.record(z.string()).optional(),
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
