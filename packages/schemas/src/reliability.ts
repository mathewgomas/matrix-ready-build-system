import { z } from 'zod';

export const sloDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  service: z.string(),
  metricTarget: z.number(),
  timeWindowDays: z.number(),
  targetLatencyMs: z.number().nullable().optional(),
  currentSli: z.number(),
  errorBudgetRemaining: z.number(),
  burnRate: z.number(),
  status: z.enum(['HEALTHY', 'WARNING', 'EXHAUSTED']),
});

export const incidentEventSchema = z.object({
  id: z.string(),
  incidentId: z.string(),
  message: z.string(),
  type: z.enum(['STATUS_CHANGE', 'ACTION_ITEM', 'MITIGATION', 'ROOT_CAUSE']),
  author: z.string(),
  timestamp: z.string(),
});

export const incidentItemSchema = z.object({
  id: z.string(),
  incidentNumber: z.string(),
  title: z.string(),
  severity: z.enum(['SEV_1', 'SEV_2', 'SEV_3', 'SEV_4']),
  status: z.enum(['INVESTIGATING', 'IDENTIFIED', 'MONITORING', 'RESOLVED']),
  impactScope: z.string(),
  commander: z.string(),
  summary: z.string().nullable().optional(),
  rootCause: z.string().nullable().optional(),
  startedAt: z.string(),
  resolvedAt: z.string().nullable().optional(),
  events: z.array(incidentEventSchema),
});

export const alertRuleSchema = z.object({
  id: z.string(),
  name: z.string(),
  metric: z.string(),
  condition: z.string(),
  threshold: z.number(),
  durationSec: z.number(),
  channel: z.enum(['SLACK', 'PAGERDUTY', 'WEBHOOK', 'EMAIL']),
  targetUrl: z.string().nullable().optional(),
  isEnabled: z.boolean(),
});

export const reliabilityOverviewSchema = z.object({
  overallAvailability: z.number(),
  mttrMinutes: z.number(),
  activeIncidentsCount: z.number(),
  slos: z.array(sloDefinitionSchema),
  activeIncidents: z.array(incidentItemSchema),
  recentResolvedIncidents: z.array(incidentItemSchema),
  alertRules: z.array(alertRuleSchema),
});

export const createIncidentSchema = z.object({
  title: z.string().min(3),
  severity: z.enum(['SEV_1', 'SEV_2', 'SEV_3', 'SEV_4']).default('SEV_2'),
  impactScope: z.string().min(3),
  commander: z.string().default('Incident Commander'),
  summary: z.string().optional(),
});

export const updateIncidentStatusSchema = z.object({
  status: z.enum(['INVESTIGATING', 'IDENTIFIED', 'MONITORING', 'RESOLVED']),
  message: z.string().min(1),
  rootCause: z.string().optional(),
});

export type SloDefinition = z.infer<typeof sloDefinitionSchema>;
export type IncidentEvent = z.infer<typeof incidentEventSchema>;
export type IncidentItem = z.infer<typeof incidentItemSchema>;
export type AlertRule = z.infer<typeof alertRuleSchema>;
export type ReliabilityOverview = z.infer<typeof reliabilityOverviewSchema>;
export type CreateIncidentInput = z.infer<typeof createIncidentSchema>;
export type UpdateIncidentStatusInput = z.infer<typeof updateIncidentStatusSchema>;
