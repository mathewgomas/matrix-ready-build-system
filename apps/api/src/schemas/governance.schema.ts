import { z } from 'zod';

export const createPolicySchema = z.object({
  body: z.object({
    name: z.string().min(3),
    description: z.string().optional(),
    framework: z.string(), // e.g., 'SOC2', 'GDPR', 'HIPAA'
    severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    rules: z.record(z.string(), z.any()),
    isEnabled: z.boolean().default(true),
  }),
});

export const reportViolationSchema = z.object({
  body: z.object({
    policyId: z.string().uuid(),
    resourceId: z.string(),
    resourceType: z.string(),
    details: z.record(z.string(), z.any()).optional(),
  }),
});

export const reviewActionSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    reason: z.string().min(3).optional(),
  }),
});
