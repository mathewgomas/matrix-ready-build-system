import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { governanceRouter } from '../../src/routes/admin/governance.routes.js';
import { prisma } from '@repo/database';
import { RBACService } from '../../src/services/rbac.service.js';

const app = express();
app.use(express.json());

// Mock authenticated user context
app.use((req, _res, next) => {
  (req as any).user = { id: 'usr-admin', email: 'admin@system.local', role: 'SUPERADMIN' };
  next();
});

app.use('/api/admin/governance', governanceRouter);

describe('Admin Governance Roles API', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(true);
  });

  it('GET /roles returns role catalog with permissions', async () => {
    vi.spyOn(prisma.role, 'findMany').mockResolvedValue([
      {
        id: 'r1',
        name: 'ADMIN',
        description: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        permissions: [{ permission: { key: 'audit:read' } }],
      },
    ] as any);

    const res = await request(app).get('/api/admin/governance/roles');
    expect(res.status).toBe(200);
    expect(res.body.roles[0].name).toBe('ADMIN');
    expect(res.body.roles[0].permissions).toContain('audit:read');
  });

  it('GET /users returns user list with assigned roles and effective permissions', async () => {
    vi.spyOn(prisma.user, 'findMany').mockResolvedValue([
      {
        id: 'u1',
        email: 'user@test.local',
        plan: 'FREE',
        roles: [
          {
            role: {
              name: 'ADMIN',
              permissions: [{ permission: { key: 'audit:read' } }],
            },
          },
        ],
      },
    ] as any);

    const res = await request(app).get('/api/admin/governance/users');
    expect(res.status).toBe(200);
    expect(res.body.users[0].email).toBe('user@test.local');
    expect(res.body.users[0].roles).toContain('ADMIN');
    expect(res.body.users[0].permissions).toContain('audit:read');
  });

  it('POST /users/:userId/roles updates roles and logs audit events in transaction', async () => {
    vi.spyOn(prisma.user, 'findUnique').mockResolvedValue({
      id: 'u1',
      roles: [{ role: { name: 'FREE' } }],
    } as any);

    vi.spyOn(prisma.role, 'findMany').mockResolvedValue([
      { id: 'role-admin', name: 'ADMIN' },
    ] as any);

    const deleteMock = vi.fn().mockResolvedValue({ count: 1 });
    const createManyMock = vi.fn().mockResolvedValue({ count: 1 });
    const auditCreateMock = vi.fn().mockResolvedValue({ id: 'evt-1' });

    vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
      return callback({
        userRole: {
          deleteMany: deleteMock,
          createMany: createManyMock,
        },
        auditEvent: {
          create: auditCreateMock,
        },
      });
    });

    const res = await request(app)
      .post('/api/admin/governance/users/u1/roles')
      .send({ roles: ['ADMIN'] });

    expect(res.status).toBe(200);
    expect(res.body.data.roles).toEqual(['ADMIN']);
    expect(deleteMock).toHaveBeenCalledWith({ where: { userId: 'u1' } });
    expect(createManyMock).toHaveBeenCalledWith({
      data: [{ userId: 'u1', roleId: 'role-admin' }],
    });
    expect(auditCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'ROLE_ASSIGNED',
          resource: 'user:u1',
        }),
      })
    );
  });

  it('POST /users/:userId/roles prevents removing the last SUPERADMIN', async () => {
    vi.spyOn(prisma.user, 'findUnique').mockResolvedValue({
      id: 'super-1',
      roles: [{ role: { name: 'SUPERADMIN' } }],
    } as any);

    vi.spyOn(prisma.userRole, 'count').mockResolvedValue(1);

    const res = await request(app)
      .post('/api/admin/governance/users/super-1/roles')
      .send({ roles: ['ADMIN'] });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Cannot remove the last SUPERADMIN');
  });
});
