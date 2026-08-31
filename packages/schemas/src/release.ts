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

export interface CreateReleaseInput {
  version: string;
  commitSha: string;
  branch: string;
  environment: string;
  leadTimeHours: number;
  canaryTrafficPct: number;
}
