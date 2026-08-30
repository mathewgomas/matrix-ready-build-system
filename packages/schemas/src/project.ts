import { z } from 'zod';

export const projectStatusEnum = z.enum(['ACTIVE', 'ARCHIVED', 'SUSPENDED']);

export const createProjectSchema = z.object({
  name: z.string().trim().min(2, 'Project name must be at least 2 characters long').max(50),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug must only contain lowercase alphanumeric characters and hyphens')
    .optional(),
  description: z.string().max(255).optional(),
});

export const updateProjectSchema = createProjectSchema.partial().extend({
  status: projectStatusEnum.optional(),
});

export const projectResponseSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable().optional(),
  status: projectStatusEnum,
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ProjectResponse = z.infer<typeof projectResponseSchema>;
export type ProjectStatus = z.infer<typeof projectStatusEnum>;
