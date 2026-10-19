import { z } from 'zod';

export const inferenceTraceSchema = z.object({
  projectId: z.string().optional(),
  userId: z.string().optional(),

  provider: z.string().min(1),
  modelName: z.string().min(1),

  promptTokens: z.number().int().min(0),
  completionTokens: z.number().int().min(0),

  temperature: z.number().min(0).max(2).optional(),

  ttftMs: z.number().int().min(0),
  latencyMs: z.number().int().min(0),

  responseId: z.string().optional(),
});

export type InferenceTraceInput = z.infer<typeof inferenceTraceSchema>;
