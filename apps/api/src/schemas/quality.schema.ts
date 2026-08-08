import { z } from 'zod';

export const isoWeekSchema = z.string().regex(/^\d{4}-W\d{2}$/, 'Week must be YYYY-WNN');

export const qualityMetricSchema = z.object({
  week: isoWeekSchema,

  buildPass: z.boolean(),

  lintPass: z.boolean(),

  e2ePass: z.boolean(),

  coverage: z.number().nullable(),

  commits: z.number().nullable(),

  testStatus: z.string().nullable(),

  buildStatus: z.string().nullable(),
});
