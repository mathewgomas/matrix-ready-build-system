import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { governanceRouter } from '../../src/routes/admin/governance.routes.js';
import { RBACService } from '../../src/services/rbac.service.js';
import { prisma } from '@repo/database';

const app = express();
app.use(express.json());

// Mock authenticated auditor user
app.use((req, _res, next) => {
  (req as any).user = { id: 'usr-auditor', email: 'auditor@compliance.org', role: 'AUDITOR' };
  next();
});

app.use('/api/admin/governance', governanceRouter);

describe('GET /api/admin/governance/evidence/export', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(true);

    vi.spyOn(prisma.governancePolicy, 'findMany').mockResolvedValue([
      { id: 'pol-1', name: 'PII Masking', category: 'PRIVACY', severity: 'HIGH' },
    ] as any);
    vi.spyOn(prisma.policyRevision, 'findMany').mockResolvedValue([]);
    vi.spyOn(prisma.policyApproval, 'findMany').mockResolvedValue([]);
    vi.spyOn(prisma.complianceViolation, 'findMany').mockResolvedValue([]);
    vi.spyOn(prisma.auditEvent, 'findMany').mockResolvedValue([]);
    vi.spyOn(prisma.auditEvent, 'create').mockResolvedValue({ id: 'audit-export-1' } as any);
  });

  it('streams a zip archive with proper attachment headers', async () => {
    const res = await request(app).get('/api/admin/governance/evidence/export').expect(200);

    expect(res.headers['content-type']).toBe('application/zip');
    expect(res.headers['content-disposition']).toMatch(
      /attachment; filename="governance-evidence-.*\.zip"/
    );
    expect(prisma.auditEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'EVIDENCE_PACKAGE_EXPORTED',
          actorEmail: 'auditor@compliance.org',
        }),
      })
    );
  });
});
