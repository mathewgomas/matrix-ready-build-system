import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '@repo/database';
import { PERMISSIONS, getEffectivePermissions, AppRole } from '@repo/schemas';
import { SessionGovernanceService } from '../../services/governance/session-governance.service.js';
import { requirePermission } from '../../middleware/rbac.middleware.js';
import { AuditEvidenceExportService } from '../../services/governance/audit-evidence-export.service.js';
import { GovernanceAnalyticsService } from '../../services/governance/governance-analytics.service.js';

import { Prisma } from '@prisma/client';
import {
  PolicyWorkflowService,
  PolicyWorkflowError,
} from '../../services/governance/policy-workflow.service.js';

import { ReviewQueueService } from '../../services/governance/review-queue.service.js';

import { PolicyDriftService } from '../../services/compliance/policy-drift.service.js';

import { ReviewEscalationService } from '../../services/governance/review-escalation.service.js';

interface AuthenticatedRequest extends Request {
  user?: {
    id?: string;
    email?: string;
    role?: string;
    orgId?: string;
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

function escapeCsvValue(val: unknown): string {
  if (val === null || val === undefined) return '""';
  let str = String(val).replace(/"/g, '""');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str}"`;
}

// 3. Audit Explorer (audit:read)
governanceRouter.get(
  '/audit',
  requirePermission(PERMISSIONS.AUDIT_READ),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { action, actorEmail, limit = '50', offset = '0' } = req.query;

      // Bound pagination parameters
      const parsedLimit = Math.min(Math.max(parseInt(String(limit), 10) || 50, 1), 100);
      const parsedOffset = Math.max(parseInt(String(offset), 10) || 0, 0);

      const where: Prisma.AuditEventWhereInput = {};
      if (action) {
        where.action = String(action);
      }
      if (actorEmail) {
        where.actorEmail = {
          contains: String(actorEmail),
          mode: 'insensitive', // PostgreSQL case-insensitive search
        };
      }

      const [total, events] = await Promise.all([
        prisma.auditEvent.count({ where }),
        prisma.auditEvent.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          take: parsedLimit,
          skip: parsedOffset,
        }),
      ]);

      res.json({
        success: true,
        total,
        limit: parsedLimit,
        offset: parsedOffset,
        events,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 4. Audit Export (audit:export)
governanceRouter.get(
  '/audit/export',
  requirePermission(PERMISSIONS.AUDIT_EXPORT),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { action, actorEmail } = req.query;

      const where: Prisma.AuditEventWhereInput = {};
      if (action) {
        where.action = String(action);
      }
      if (actorEmail) {
        where.actorEmail = {
          contains: String(actorEmail),
          mode: 'insensitive',
        };
      }

      const events = await prisma.auditEvent.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 1000,
      });

      const headers = ['id', 'action', 'actorEmail', 'resource', 'createdAt'].join(',') + '\n';
      const csvRows = events.map((e) =>
        [
          escapeCsvValue(e.id),
          escapeCsvValue(e.action),
          escapeCsvValue(e.actorEmail),
          escapeCsvValue(e.resource ?? ''),
          escapeCsvValue(e.createdAt.toISOString()),
        ].join(',')
      );

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="audit-export-${new Date().toISOString().slice(0, 10)}.csv"`
      );
      res.status(200).send(headers + csvRows.join('\n'));
    } catch (error) {
      next(error);
    }
  }
);

// 5. Role Catalog (roles:assign)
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
        permissions: r.permissions.map((p) => p.permission.key),
      }));

      res.json({ success: true, roles: formatted });
    } catch (error) {
      next(error);
    }
  }
);

// 6. User Inventory with Roles & Effective Permissions (roles:assign)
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
              role: {
                include: {
                  permissions: {
                    include: {
                      permission: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });

      const formatted = users.map((u) => {
        const assignedRoleNames =
          u.roles.length > 0
            ? (u.roles.map((r) => r.role.name) as AppRole[])
            : ([u.plan?.toUpperCase() || 'FREE'] as AppRole[]);

        const effectivePermissions = getEffectivePermissions(assignedRoleNames);

        return {
          id: u.id,
          email: u.email,
          roles: assignedRoleNames,
          permissions: effectivePermissions,
        };
      });

      res.json({ users: formatted });
    } catch (error) {
      next(error);
    }
  }
);

// 7. Role Assignment & Discrete Audit Events (roles:assign)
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

      // Last SUPERADMIN Safeguard
      if (oldRoles.includes('SUPERADMIN') && !requestedRoles.includes('SUPERADMIN')) {
        const superAdminCount = await prisma.userRole.count({
          where: { role: { name: 'SUPERADMIN' } },
        });

        if (superAdminCount <= 1) {
          res.status(409).json({ error: 'Cannot remove the last SUPERADMIN' });
          return;
        }
      }

      const actorEmail = req.user?.email || 'superadmin@system.local';
      const actorId = req.user?.id || 'actor_superadmin';
      const ipHeader = req.headers['x-forwarded-for'];
      const ipAddress =
        typeof ipHeader === 'string' ? ipHeader : req.socket.remoteAddress || '127.0.0.1';
      const orgId: string =
        'orgId' in targetUser && typeof (targetUser as Record<string, unknown>).orgId === 'string'
          ? ((targetUser as Record<string, unknown>).orgId as string)
          : 'default';

      const dbRoles = await prisma.role.findMany({
        where: { name: { in: requestedRoles } },
      });

      const addedRoles = requestedRoles.filter((r) => !oldRoles.includes(r));
      const revokedRoles = oldRoles.filter((r) => !requestedRoles.includes(r));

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

        // Discrete ROLE_ASSIGNED audit events
        for (const role of addedRoles) {
          await tx.auditEvent.create({
            data: {
              action: 'ROLE_ASSIGNED',
              actorEmail,
              resource: `user:${userId}`,
              ipAddress,
              orgId,
              metadata: JSON.stringify({
                eventType: 'ROLE_ASSIGNED',
                actorId,
                targetUserId: userId,
                role,
              }),
            },
          });
        }

        // Discrete ROLE_REVOKED audit events
        for (const role of revokedRoles) {
          await tx.auditEvent.create({
            data: {
              action: 'ROLE_REVOKED',
              actorEmail,
              resource: `user:${userId}`,
              ipAddress,
              orgId,
              metadata: JSON.stringify({
                eventType: 'ROLE_REVOKED',
                actorId,
                targetUserId: userId,
                role,
              }),
            },
          });
        }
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

// ============================================================================
// POLICY LIFECYCLE WORKFLOW (Sprint 3A)
// ============================================================================

// 1. Submit DRAFT for Review (policies:submit)
governanceRouter.post(
  '/policies/:id/submit',
  requirePermission(PERMISSIONS.POLICIES_SUBMIT),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { comments } = req.body || {};
      const context = {
        actorId: req.user?.id || 'usr-system',
        actorEmail: req.user?.email || 'admin@system.local',
        comments,
        ipAddress: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress,
      };

      const result = await PolicyWorkflowService.submitForReview(id, context);
      res.json({ success: true, data: result });
    } catch (error) {
      if (error instanceof PolicyWorkflowError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      next(error);
    }
  }
);

// 2. Approve Policy (policies:approve)
governanceRouter.post(
  '/policies/:id/approve',
  requirePermission(PERMISSIONS.POLICIES_APPROVE),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { comments } = req.body || {};
      const context = {
        actorId: req.user?.id || 'usr-system',
        actorEmail: req.user?.email || 'admin@system.local',
        comments,
        ipAddress: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress,
      };

      const result = await PolicyWorkflowService.approvePolicy(id, context);
      res.json({ success: true, data: result });
    } catch (error) {
      if (error instanceof PolicyWorkflowError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      next(error);
    }
  }
);

// 3. Reject Policy (policies:approve)
governanceRouter.post(
  '/policies/:id/reject',
  requirePermission(PERMISSIONS.POLICIES_APPROVE),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { comments } = req.body || {};
      const context = {
        actorId: req.user?.id || 'usr-system',
        actorEmail: req.user?.email || 'admin@system.local',
        comments,
        ipAddress: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress,
      };

      const result = await PolicyWorkflowService.rejectPolicy(id, context);
      res.json({ success: true, data: result });
    } catch (error) {
      if (error instanceof PolicyWorkflowError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      next(error);
    }
  }
);

// 4. Activate / Publish Policy (policies:publish)
governanceRouter.post(
  '/policies/:id/activate',
  requirePermission(PERMISSIONS.POLICIES_PUBLISH),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const context = {
        actorId: req.user?.id || 'usr-system',
        actorEmail: req.user?.email || 'admin@system.local',
        ipAddress: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress,
      };

      const result = await PolicyWorkflowService.activatePolicy(id, context);
      res.json({ success: true, data: result });
    } catch (error) {
      if (error instanceof PolicyWorkflowError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      next(error);
    }
  }
);

// 5. Archive Policy (policies:write)
governanceRouter.post(
  '/policies/:id/archive',
  requirePermission(PERMISSIONS.POLICIES_WRITE),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const context = {
        actorId: req.user?.id || 'usr-system',
        actorEmail: req.user?.email || 'admin@system.local',
        ipAddress: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress,
      };

      const result = await PolicyWorkflowService.archivePolicy(id, context);
      res.json({ success: true, data: result });
    } catch (error) {
      if (error instanceof PolicyWorkflowError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      next(error);
    }
  }
);

// 6. Policy History & Revisions (policies:read)
governanceRouter.get(
  '/policies/:id/history',
  requirePermission(PERMISSIONS.POLICIES_READ),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const result = await PolicyWorkflowService.getHistory(id);
      res.json({ success: true, data: result });
    } catch (error) {
      if (error instanceof PolicyWorkflowError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      next(error);
    }
  }
);

// ============================================================================
// REVIEW QUEUE & SLA APIS (Sprint 3B.3)
// ============================================================================

// 1. Pending Review Queue (policies:review or policies:approve)
governanceRouter.get(
  '/policies/reviews/pending',
  requirePermission(PERMISSIONS.POLICIES_REVIEW),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // AFTER:
      const { stage, slaStatus, assignedToId } = req.query;
      const queue = await ReviewQueueService.getQueue({
        stage:
          typeof stage === 'string'
            ? (stage as unknown as Parameters<typeof ReviewQueueService.getQueue>[0]['stage'])
            : undefined,
        slaStatus:
          typeof slaStatus === 'string'
            ? (slaStatus as unknown as Parameters<
                typeof ReviewQueueService.getQueue
              >[0]['slaStatus'])
            : undefined,
        assignedToId: typeof assignedToId === 'string' ? assignedToId : undefined,
      });
      res.json({ success: true, count: queue.length, data: queue });
    } catch (error) {
      next(error);
    }
  }
);

// 2. Personal Review Queue (policies:review)
governanceRouter.get(
  '/policies/reviews/mine',
  requirePermission(PERMISSIONS.POLICIES_REVIEW),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const reviewerId = req.user?.id;
      if (!reviewerId) {
        res.status(401).json({ error: 'User context required' });
        return;
      }
      const myQueue = await ReviewQueueService.getMyReviews(reviewerId);
      res.json({ success: true, count: myQueue.length, data: myQueue });
    } catch (error) {
      next(error);
    }
  }
);

// 3. Review Queue Workload & SLA Metrics
governanceRouter.get(
  '/policies/reviews/metrics',
  requirePermission(PERMISSIONS.POLICIES_READ),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const metrics = await ReviewQueueService.getWorkloadMetrics();
      res.json({ success: true, data: metrics });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================================
// CONTINUOUS COMPLIANCE & POLICY DRIFT APIS (Sprint 3B.5)
// ============================================================================

// Scan Runtime Targets For Policy Drift (policies:write or policies:review)
governanceRouter.post(
  '/policies/drift/scan',
  requirePermission(PERMISSIONS.POLICIES_REVIEW),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { targets } = req.body || {};
      if (!Array.isArray(targets)) {
        res.status(400).json({ error: 'Body must include an array of runtime targets' });
        return;
      }

      const actorEmail = req.user?.email || 'admin:drift-check';
      const summary = await PolicyDriftService.scanForDrift(targets, actorEmail);

      res.json({ success: true, data: summary });
    } catch (error) {
      next(error);
    }
  }
);

// Reassign reviewer for a pending approval
governanceRouter.post(
  '/policies/reviews/:id/assign',
  requirePermission(PERMISSIONS.POLICIES_REVIEW),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { assignedToId } = req.body;
      if (!assignedToId) {
        res.status(400).json({ error: 'assignedToId is required' });
        return;
      }
      const updated = await ReviewQueueService.assignReviewer(id, assignedToId);
      res.json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  }
);

// Manually trigger immediate escalation for stalled stage
governanceRouter.post(
  '/policies/reviews/:id/escalate',
  requirePermission(PERMISSIONS.POLICIES_REVIEW),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const actorEmail = req.user?.email || 'admin@system.local';
      const updated = await ReviewEscalationService.forceEscalate(
        id,
        actorEmail,
        reason || 'Manual administrative escalation'
      );
      res.json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================================
// AUDIT EVIDENCE EXPORT API (Sprint 4B)
// ============================================================================

// Download comprehensive signed governance evidence bundle (zip)
governanceRouter.get(
  '/evidence/export',
  requirePermission(PERMISSIONS.POLICIES_READ),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const actorEmail = req.user?.email || 'admin@governance.local';
      const orgId = req.user?.orgId || 'default';

      await AuditEvidenceExportService.streamEvidenceZip(res, actorEmail, orgId);
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================================
// GOVERNANCE ANALYTICS & EXECUTIVE REPORTING (Sprint 4C)
// ============================================================================

governanceRouter.get(
  '/analytics/posture',
  requirePermission(PERMISSIONS.AUDIT_READ),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const posture = await GovernanceAnalyticsService.getCompliancePosture();
      res.json({ success: true, data: posture });
    } catch (error) {
      next(error);
    }
  }
);

governanceRouter.get(
  '/analytics/reviews',
  requirePermission(PERMISSIONS.POLICIES_REVIEW),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const windowDays = parseInt(String(req.query.window || '90'), 10) || 90;
      const reviews = await GovernanceAnalyticsService.getReviewAnalytics(windowDays);
      res.json({ success: true, data: reviews });
    } catch (error) {
      next(error);
    }
  }
);

governanceRouter.get(
  '/analytics/reviewers',
  requirePermission(PERMISSIONS.POLICIES_REVIEW),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const windowDays = parseInt(String(req.query.window || '90'), 10) || 90;
      const reviewers = await GovernanceAnalyticsService.getReviewerAnalytics(windowDays);
      res.json({ success: true, data: reviewers });
    } catch (error) {
      next(error);
    }
  }
);

governanceRouter.get(
  '/analytics/readiness',
  requirePermission(PERMISSIONS.AUDIT_READ),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const readiness = await GovernanceAnalyticsService.getAuditReadiness();
      res.json({ success: true, data: readiness });
    } catch (error) {
      next(error);
    }
  }
);
