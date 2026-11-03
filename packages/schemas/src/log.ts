import { z } from 'zod';

export const logLevelEnum = z.enum(['DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL']);

export const ingestLogSchema = z.object({
  projectId: z.string().uuid('Valid project UUID is required'),
  level: logLevelEnum.default('INFO'),
  message: z.string().min(1, 'Log message cannot be empty'),
  context: z.record(z.string(), z.unknown()).optional(),
  timestamp: z
    .string()
    .datetime({ offset: true })
    .optional()
    .transform((val) => (val ? new Date(val) : new Date())),
});

export const logQuerySchema = z.object({
  projectId: z.string().uuid(),
  level: logLevelEnum.optional(),
  search: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type IngestLogInput = z.infer<typeof ingestLogSchema>;
export type LogQueryInput = z.infer<typeof logQuerySchema>;
export type LogLevel = z.infer<typeof logLevelEnum>;
