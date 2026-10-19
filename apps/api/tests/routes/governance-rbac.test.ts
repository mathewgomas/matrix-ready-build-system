import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { governanceRouter } from '../../src/routes/admin/governance.routes.js';
import { RBACService } from '../../src/services/rbac.service.js';
import { SessionGovernanceService } from '../../src/services/governance/session-governance.service.js';
import { prisma } from '@repo/database';

describe('Governance API RBAC Route Guards', () => {
  let app: express.Express;
  let currentUser: { id: string; email: string; role?: string } | null;

  beforeEach(() => {
    app = express();
    app.use(express.json());

    app.use((req, res, next) => {
      if (currentUser) {
        (req as any).user = currentUser;
      }
      next();
    });

    app.use('/admin/governance', governanceRouter);

    vi.clearAllMocks();
  });

  describe('POST /admin/governance/sessions/:sessionId/revoke', () => {
    it('returns 403 Forbidden for FREE users lacking sessions:revoke', async () => {
      currentUser = { id: 'usr_free', email: 'free@system.local' };
      vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(false);

      const res = await request(app).post('/admin/governance/sessions/sess_123/revoke');

      expect(res.status).toBe(403);
      expect(res.body).toEqual({
        error: 'Forbidden: Insufficient permissions',
        required: 'sessions:revoke',
      });
    });

    it('returns 200 OK for ADMIN users holding sessions:revoke', async () => {
      currentUser = { id: 'usr_admin', email: 'admin@system.local' };
      vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(true);
      vi.spyOn(SessionGovernanceService, 'revokeSession').mockResolvedValue({
        success: true,
      } as any);

      const res = await request(app).post('/admin/governance/sessions/sess_123/revoke');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('GET /admin/governance/audit', () => {
    it('returns 403 Forbidden for PRO users lacking audit:read', async () => {
      currentUser = { id: 'usr_pro', email: 'pro@system.local' };
      vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(false);

      const res = await request(app).get('/admin/governance/audit');

      expect(res.status).toBe(403);
      expect(res.body.required).toBe('audit:read');
    });

    it('returns 200 OK for ADMIN users holding audit:read', async () => {
      currentUser = { id: 'usr_admin', email: 'admin@system.local' };
      vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(true);
      vi.spyOn(prisma.auditEvent, 'count').mockResolvedValue(0 as any);
      vi.spyOn(prisma.auditEvent, 'findMany').mockResolvedValue([] as any);

      const res = await request(app).get('/admin/governance/audit');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('GET /admin/governance/audit/export', () => {
    it('returns 403 Forbidden for ADMIN users lacking audit:export', async () => {
      currentUser = { id: 'usr_admin', email: 'admin@system.local' };
      vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(false);

      const res = await request(app).get('/admin/governance/audit/export');

      expect(res.status).toBe(403);
      expect(res.body.required).toBe('audit:export');
    });

    it('returns 200 OK and CSV for SUPERADMIN holding audit:export', async () => {
      currentUser = { id: 'usr_superadmin', email: 'super@system.local' };
      vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(true);
      vi.spyOn(prisma.auditEvent, 'findMany').mockResolvedValue([
        {
          id: 'evt_1',
          action: 'session:revoke',
          actorEmail: 'admin@system.local',
          resource: 'sess_1',
          createdAt: new Date('2026-09-19T06:00:00.000Z'),
        } as any,
      ]);

      const res = await request(app).get('/admin/governance/audit/export');

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.text).toContain('session:revoke');
    });
  });

  describe('Role Management Endpoints (roles:assign)', () => {
    it('returns 403 Forbidden for ADMIN users lacking roles:assign on GET /roles', async () => {
      currentUser = { id: 'usr_admin', email: 'admin@system.local' };
      vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(false);

      const res = await request(app).get('/admin/governance/roles');

      expect(res.status).toBe(403);
      expect(res.body.required).toBe('roles:assign');
    });

    it('returns 200 OK for SUPERADMIN users on GET /roles', async () => {
      currentUser = { id: 'usr_superadmin', email: 'super@system.local' };
      vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(true);
      vi.spyOn(prisma.role, 'findMany').mockResolvedValue([
        { id: 'r1', name: 'ADMIN', permissions: [] } as any,
      ]);

      const res = await request(app).get('/admin/governance/roles');

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.roles)).toBe(true);
    });

    it('returns 403 Forbidden for ADMIN users attempting POST /users/:userId/roles', async () => {
      currentUser = { id: 'usr_admin', email: 'admin@system.local' };
      vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(false);

      const res = await request(app)
        .post('/admin/governance/users/usr_target/roles')
        .send({ roles: ['ADMIN'] });

      expect(res.status).toBe(403);
      expect(res.body.required).toBe('roles:assign');
    });

    it('returns 409 Conflict when attempting to remove the last remaining SUPERADMIN', async () => {
      currentUser = { id: 'usr_superadmin', email: 'super@system.local' };
      vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(true);
      vi.spyOn(prisma.user, 'findUnique').mockResolvedValue({
        id: 'usr_superadmin',
        roles: [{ role: { name: 'SUPERADMIN' } }],
      } as any);
      vi.spyOn(prisma.userRole, 'count').mockResolvedValue(1);

      const res = await request(app)
        .post('/admin/governance/users/usr_superadmin/roles')
        .send({ roles: ['ADMIN'] });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('Cannot remove the last SUPERADMIN');
    });
  });
});
