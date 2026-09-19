import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '@repo/database';
import { PERMISSIONS } from '@repo/schemas';
import { SessionGovernanceService } from '../../services/governance/session-governance.service.js';
import { requirePermission } from '../../middleware/rbac.middleware.js';

interface AuthenticatedRequest extends Request {
  user?: {
    id?: string;
    email?: string;
    role?: string;
  };
}

export const governanceRouter = Router();

// 1. Session Discovery (sessions:read)
governanceRouter.get(
  '/sessions',
  requirePermission(PERMISSIONS.SESSIONS_READ),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const onlyActive = req.query.active === 'true';
      const sessions = await SessionGovernanceService.listSessions(onlyActive);
      res.json({ success: true, data: sessions });
    } catch (error) {
      next(error);
    }
  }
);

governanceRouter.get(
  '/sessions/:userId',
  requirePermission(PERMISSIONS.SESSIONS_READ),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const sessions = await SessionGovernanceService.listSessionsByUser(userId);
      res.json({ success: true, data: sessions });
    } catch (error) {
      next(error);
    }
  }
);

// 2. Session Revocation (sessions:revoke)
governanceRouter.post(
  '/sessions/:sessionId/revoke',
  requirePermission(PERMISSIONS.SESSIONS_REVOKE),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { sessionId } = req.params;
      const actorEmail = req.user?.email || 'admin@system.local';
      const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;

      const result = await SessionGovernanceService.revokeSession(sessionId, actorEmail, ipAddress);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
);

governanceRouter.post(
  '/users/:userId/revoke-all',
  requirePermission(PERMISSIONS.SESSIONS_REVOKE),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const actorEmail = req.user?.email || 'admin@system.local';
      const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;

      const result = await SessionGovernanceService.revokeAllUserSessions(
        userId,
        actorEmail,
        ipAddress
      );
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
);

// 3. Audit Explorer (audit:read)
governanceRouter.get(
  '/audit',
  requirePermission(PERMISSIONS.AUDIT_READ),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { action, actorEmail, limit = '50', offset = '0' } = req.query;

      const whereClause: Record<string, unknown> = {};
      if (action) whereClause.action = String(action);
      if (actorEmail) whereClause.actorEmail = { contains: String(actorEmail) };

      const [total, events] = await Promise.all([
        prisma.auditEvent.count({ where: whereClause }),
        prisma.auditEvent.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          take: Number(limit),
          skip: Number(offset),
        }),
      ]);

      res.json({ success: true, total, events });
    } catch (error) {
      next(error);
    }
  }
);

// 4. Audit Export (audit:export)
governanceRouter.get(
  '/audit/export',
  requirePermission(PERMISSIONS.AUDIT_EXPORT),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const events = await prisma.auditEvent.findMany({
        orderBy: { createdAt: 'desc' },
        take: 1000,
      });

      const headers = 'id,action,actorEmail,resource,createdAt\n';
      const csvRows = events.map(
        (e) =>
          `"${e.id}","${e.action}","${e.actorEmail}","${e.resource || ''}","${e.createdAt.toISOString()}"`
      );

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="audit-export.csv"');
      res.status(200).send(headers + csvRows.join('\n'));
    } catch (error) {
      next(error);
    }
  }
);

// 5. Role & Permission Catalog (roles:assign)
governanceRouter.get(
  '/roles',
  requirePermission(PERMISSIONS.ROLES_ASSIGN),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const roles = await prisma.role.findMany({
        include: {
          permissions: {
            include: { permission: true },
          },
        },
        orderBy: { name: 'asc' },
      });

      const formatted = roles.map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        permissions: r.permissions.map((p) => p.permission.key),
      }));

      res.json({ success: true, roles: formatted });
    } catch (error) {
      next(error);
    }
  }
);

// 6. User Role Inventory (roles:assign)
governanceRouter.get(
  '/users',
  requirePermission(PERMISSIONS.ROLES_ASSIGN),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          email: true,
          plan: true,
          roles: {
            include: {
              role: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });

      const formatted = users.map((u) => ({
        id: u.id,
        email: u.email,
        plan: u.plan,
        roles:
          u.roles.length > 0 ? u.roles.map((r) => r.role.name) : [u.plan?.toUpperCase() || 'FREE'],
      }));

      res.json({ success: true, users: formatted });
    } catch (error) {
      next(error);
    }
  }
);

// 7. Role Assignment & Audit Event (roles:assign)
governanceRouter.post(
  '/users/:userId/roles',
  requirePermission(PERMISSIONS.ROLES_ASSIGN),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const { roles: requestedRoles } = req.body as { roles: string[] };

      if (!Array.isArray(requestedRoles)) {
        res.status(400).json({ error: 'roles array is required' });
        return;
      }

      const targetUser = await prisma.user.findUnique({
        where: { id: userId },
        include: { roles: { include: { role: true } } },
      });

      if (!targetUser) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      const oldRoles = targetUser.roles.map((r) => r.role.name);
      const actorEmail = req.user?.email || 'superadmin@system.local';
      const ipHeader = req.headers['x-forwarded-for'];
      const ipAddress =
        typeof ipHeader === 'string' ? ipHeader : req.socket.remoteAddress || '127.0.0.1';

      const dbRoles = await prisma.role.findMany({
        where: { name: { in: requestedRoles } },
      });

      await prisma.$transaction(async (tx) => {
        await tx.userRole.deleteMany({
          where: { userId },
        });

        if (dbRoles.length > 0) {
          await tx.userRole.createMany({
            data: dbRoles.map((role) => ({
              userId,
              roleId: role.id,
            })),
          });
        }

        const orgId =
          'orgId' in targetUser && typeof targetUser.orgId === 'string'
            ? targetUser.orgId
            : 'default';

        await tx.auditEvent.create({
          data: {
            action: 'ROLES_ASSIGNED',
            actorEmail,
            resource: `user:${userId}`,
            ipAddress,
            orgId,
            metadata: JSON.stringify({
              targetUserId: userId,
              oldRoles,
              newRoles: requestedRoles,
            }),
          },
        });
      });

      res.json({
        success: true,
        data: {
          userId,
          roles: requestedRoles,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);
