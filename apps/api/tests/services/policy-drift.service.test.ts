import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  PolicyDriftService,
  RuntimePolicyTarget,
} from '../../src/services/compliance/policy-drift.service.js';
import { prisma } from '@repo/database';
import { PolicyStatus } from '../../src/services/governance/policy-workflow.service.js';

describe('PolicyDriftService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const canonicalActivePolicies = [
    {
      id: 'pol-pii',
      name: 'PII Scrubbing Policy',
      category: 'DATA_MASKING',
      severity: 'HIGH',
      action: 'BLOCK',
      isEnabled: true,
      status: PolicyStatus.ACTIVE,
      version: 2,
    },
    {
      id: 'pol-rate',
      name: 'Rate Limiting Policy',
      category: 'TRAFFIC',
      severity: 'MEDIUM',
      action: 'ALERT',
      isEnabled: true,
      status: PolicyStatus.ACTIVE,
      version: 1,
    },
  ];

  it('detects no drift when runtime targets match active canonical policies exactly', async () => {
    vi.spyOn(prisma.governancePolicy, 'findMany').mockResolvedValue(canonicalActivePolicies as any);

    const runtimeTargets: RuntimePolicyTarget[] = [
      {
        id: 'pol-pii',
        action: 'BLOCK',
        severity: 'HIGH',
        isEnabled: true,
      },
      {
        id: 'pol-rate',
        action: 'ALERT',
        severity: 'MEDIUM',
        isEnabled: true,
      },
    ];

    const result = await PolicyDriftService.scanForDrift(runtimeTargets);

    expect(result.scannedCount).toBe(2);
    expect(result.driftCount).toBe(0);
    expect(result.violationsCreated).toBe(0);
    expect(result.drifts).toHaveLength(0);
  });

  it('detects POLICY_BYPASS when a canonical enabled policy is disabled in runtime', async () => {
    vi.spyOn(prisma.governancePolicy, 'findMany').mockResolvedValue(canonicalActivePolicies as any);

    const violationCreate = vi.fn().mockResolvedValue({});
    const auditCreate = vi.fn().mockResolvedValue({});

    vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => {
      return cb({
        complianceViolation: { create: violationCreate },
        auditEvent: { create: auditCreate },
      });
    });

    const runtimeTargets: RuntimePolicyTarget[] = [
      {
        id: 'pol-pii',
        action: 'BLOCK',
        severity: 'HIGH',
        isEnabled: false, // Bypass!
      },
    ];

    const result = await PolicyDriftService.scanForDrift(runtimeTargets);

    expect(result.driftCount).toBe(1);
    expect(result.drifts[0]?.driftType).toBe('POLICY_BYPASS');
    expect(violationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          policyId: 'pol-pii',
          violationType: 'POLICY_BYPASS',
          detail: expect.any(String),
        }),
      })
    );
    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'POLICY_DRIFT_DETECTED',
        }),
      })
    );
  });

  it('detects ACTION_MISMATCH and SEVERITY_DOWNGRADE drifts', async () => {
    vi.spyOn(prisma.governancePolicy, 'findMany').mockResolvedValue(canonicalActivePolicies as any);

    const violationCreate = vi.fn().mockResolvedValue({});
    const auditCreate = vi.fn().mockResolvedValue({});

    vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => {
      return cb({
        complianceViolation: { create: violationCreate },
        auditEvent: { create: auditCreate },
      });
    });

    const runtimeTargets: RuntimePolicyTarget[] = [
      {
        id: 'pol-pii',
        action: 'LOG', // Mismatch! Canonical is BLOCK
        severity: 'LOW', // Downgrade! Canonical is HIGH
        isEnabled: true,
      },
    ];

    const result = await PolicyDriftService.scanForDrift(runtimeTargets);

    expect(result.driftCount).toBe(2);
    const types = result.drifts.map((d) => d.driftType);
    expect(types).toContain('ACTION_MISMATCH');
    expect(types).toContain('SEVERITY_DOWNGRADE');
    expect(violationCreate).toHaveBeenCalledTimes(2);
  });

  it('flags UNAPPROVED_OVERRIDE when runtime runs unknown or inactive policy', async () => {
    vi.spyOn(prisma.governancePolicy, 'findMany').mockResolvedValue(canonicalActivePolicies as any);

    const auditCreate = vi.fn().mockResolvedValue({});
    vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => {
      return cb({
        auditEvent: { create: auditCreate },
      });
    });

    const runtimeTargets: RuntimePolicyTarget[] = [
      {
        id: 'pol-shadow-rule',
        action: 'ALLOW',
        severity: 'LOW',
        isEnabled: true,
      },
    ];

    const result = await PolicyDriftService.scanForDrift(runtimeTargets);

    expect(result.driftCount).toBe(1);
    expect(result.drifts[0]?.driftType).toBe('UNAPPROVED_OVERRIDE');
    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'POLICY_DRIFT_DETECTED',
          resource: 'policy:pol-shadow-rule',
        }),
      })
    );
  });
});
