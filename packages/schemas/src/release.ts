import { z } from 'zod';

export type ReleaseStatus = 'SUCCESS' | 'FAILED' | 'ROLLED_BACK' | 'CANARY_ACTIVE';

export interface ReleaseItem {
  id: string;
  version: string;
  commitSha: string;
  branch: string;
  environment: string;
  status: ReleaseStatus;
  leadTimeHours: number;
  canaryTrafficPct: number;
  canaryErrorRate: number;
  canaryLatencyP95: number;
  isCanaryHealthy: boolean;
  deployedAt: string;
  rolledBackAt: string | null;
}

export interface DoraMetrics {
  deploymentFrequencyPerWeek: number;
  leadTimeForChangesHours: number;
  changeFailureRatePercent: number;
  meanTimeToRestoreMinutes: number;
  doraRating: 'ELITE' | 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface ReleaseGovernancePayload {
  dora: DoraMetrics;
  activeCanary: ReleaseItem | null;
  recentReleases: ReleaseItem[];
}

export const createReleaseSchema = z.object({
  version: z.string().min(1),
  commitSha: z.string().min(1),
  branch: z.string().min(1),
  environment: z.string().min(1),
  leadTimeHours: z.number(),
  canaryTrafficPct: z.number(),
});

export type CreateReleaseInput = z.infer<typeof createReleaseSchema>;
