import { prisma } from '@repo/database';
import { PolicyStatus } from '../governance/policy-workflow.service.js';

export interface RuntimePolicyTarget {
  id: string; // Target policy identifier
  action: string; // e.g. "BLOCK", "LOG", "ALERT"
  severity: string; // e.g. "CRITICAL", "HIGH", "MEDIUM", "LOW"
  isEnabled: boolean; // e.g. whether enforcement is actually toggled on in runtime
  parameters?: Record<string, unknown>; // e.g. threshold limits, pii filters
}

export type DriftType =
  'ACTION_MISMATCH' | 'SEVERITY_DOWNGRADE' | 'UNAPPROVED_OVERRIDE' | 'POLICY_BYPASS';

export interface DriftDetectionResult {
  policyId: string;
  policyName: string;
  driftType: DriftType;
  expected: Record<string, unknown>;
  actual: Record<string, unknown>;
  description: string;
}

export interface DriftScanSummary {
  scannedCount: number;
  driftCount: number;
  violationsCreated: number;
  drifts: DriftDetectionResult[];
}

export class PolicyDriftService {
  /**
   * Scans a runtime configuration against canonical ACTIVE policies.
   * If discrepancies exist, logs durable ComplianceViolations and AuditEvents.
   */
  static async scanForDrift(
    runtimeTargets: RuntimePolicyTarget[],
    actorEmail = 'system:drift-detector'
  ): Promise<DriftScanSummary> {
    // 1. Fetch canonical ACTIVE policies from database
    const activePolicies = await prisma.governancePolicy.findMany({
      where: {
        status: PolicyStatus.ACTIVE,
      },
    });

    const activePolicyMap = new Map(activePolicies.map((p) => [p.id, p]));
    const detectedDrifts: DriftDetectionResult[] = [];
    let violationsCreated = 0;

    for (const runtime of runtimeTargets) {
      const canonical = activePolicyMap.get(runtime.id);

      // Condition 1: Runtime target does not exist or is not ACTIVE
      if (!canonical) {
        detectedDrifts.push({
          policyId: runtime.id,
          policyName: 'UNKNOWN_OR_INACTIVE',
          driftType: 'UNAPPROVED_OVERRIDE',
          expected: { status: PolicyStatus.ACTIVE },
          actual: { status: 'NOT_FOUND_OR_INACTIVE' },
          description: `Policy ${runtime.id} is running in runtime but is not an ACTIVE policy in governance registry.`,
        });
        continue;
      }

      // Condition 2: Enforcement bypassed (Canonical says enabled, runtime has it disabled)
      if (canonical.isEnabled && !runtime.isEnabled) {
        detectedDrifts.push({
          policyId: canonical.id,
          policyName: canonical.name,
          driftType: 'POLICY_BYPASS',
          expected: { isEnabled: canonical.isEnabled },
          actual: { isEnabled: runtime.isEnabled },
          description: `Enforcement bypass: Policy ${canonical.name} (${canonical.id}) is disabled in runtime.`,
        });
      }

      // Condition 3: Action mismatch (e.g. Expected BLOCK, Runtime uses LOG or ALLOW)
      if (canonical.action !== runtime.action) {
        detectedDrifts.push({
          policyId: canonical.id,
          policyName: canonical.name,
          driftType: 'ACTION_MISMATCH',
          expected: { action: canonical.action },
          actual: { action: runtime.action },
          description: `Action mismatch on ${canonical.name}: expected ${canonical.action}, runtime executing ${runtime.action}.`,
        });
      }

      // Condition 4: Severity downgraded (e.g. Canonical is HIGH/CRITICAL, runtime reports LOW)
      if (canonical.severity !== runtime.severity) {
        detectedDrifts.push({
          policyId: canonical.id,
          policyName: canonical.name,
          driftType: 'SEVERITY_DOWNGRADE',
          expected: { severity: canonical.severity },
          actual: { severity: runtime.severity },
          description: `Severity drift on ${canonical.name}: expected ${canonical.severity}, runtime reported ${runtime.severity}.`,
        });
      }
    }

    // 2. Persist ComplianceViolations and record non-repudiation AuditEvents
    for (const drift of detectedDrifts) {
      await prisma.$transaction(async (tx) => {
        // Record violation associated with policy if policy exists
        if (drift.policyName !== 'UNKNOWN_OR_INACTIVE') {
          await tx.complianceViolation.create({
            data: {
              policyId: drift.policyId,
              actorEmail,
              violationType: drift.driftType,
              severity: 'CRITICAL',
              detail: drift.description,
              mitigation: 'Restore runtime configuration to match canonical policy specification.',
            },
          });
          violationsCreated++;
        }

        // Record governance audit log
        await tx.auditEvent.create({
          data: {
            action: 'POLICY_DRIFT_DETECTED',
            actorEmail,
            resource: `policy:${drift.policyId}`,
            ipAddress: '127.0.0.1',
            orgId: 'default',
            metadata: JSON.stringify({
              driftType: drift.driftType,
              expected: drift.expected,
              actual: drift.actual,
              description: drift.description,
            }),
          },
        });
      });
    }

    return {
      scannedCount: runtimeTargets.length,
      driftCount: detectedDrifts.length,
      violationsCreated,
      drifts: detectedDrifts,
    };
  }
}
