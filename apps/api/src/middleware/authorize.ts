import { Request, Response, NextFunction } from 'express';
import { Role, isValidRole, roleHasPermission } from '../auth/roles.js';
import { Permission } from '../auth/permissions.js';

export const AuthAuditEvent = {
  ACCESS_GRANTED: 'ACCESS_GRANTED',
  ACCESS_DENIED: 'ACCESS_DENIED',
  ROLE_CHECK_FAILED: 'ROLE_CHECK_FAILED',
  PERMISSION_CHECK_FAILED: 'PERMISSION_CHECK_FAILED',
} as const;

export type AuthAuditEventType = (typeof AuthAuditEvent)[keyof typeof AuthAuditEvent];

function logAuthAudit(
  event: AuthAuditEventType,
  req: Request,
  details: Record<string, unknown> = {}
) {
  const payload = {
    timestamp: new Date().toISOString(),
    event,
    requestId: req.requestId || (req.headers['x-request-id'] as string) || 'no-request-id',
    userId: req.user?.id || req.user?.userId || 'anonymous',
    role: req.user?.role || 'NONE',
    path: req.originalUrl || req.url,
    method: req.method,
    ip: req.ip,
    ...details,
  };
  console.info(`[AUTH_AUDIT] ${JSON.stringify(payload)}`);
}

/**
 * Restricts route access to specific allowed role(s)
 */
export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      logAuthAudit(AuthAuditEvent.ACCESS_DENIED, req, { reason: 'UNAUTHENTICATED' });
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const userRole = req.user.role as string;
    if (!isValidRole(userRole) || !allowedRoles.includes(userRole)) {
      logAuthAudit(AuthAuditEvent.ROLE_CHECK_FAILED, req, {
        requiredRoles: allowedRoles,
        userRole,
      });
      res.status(403).json({
        success: false,
        error: 'Forbidden: Insufficient role permissions',
      });
      return;
    }

    logAuthAudit(AuthAuditEvent.ACCESS_GRANTED, req, { evaluated: 'role', allowedRoles });
    next();
  };
}

/**
 * Restricts route access to specific required permission(s)
 */
export function requirePermission(...requiredPermissions: Permission[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      logAuthAudit(AuthAuditEvent.ACCESS_DENIED, req, { reason: 'UNAUTHENTICATED' });
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const userRole = req.user.role as string;
    if (!isValidRole(userRole)) {
      logAuthAudit(AuthAuditEvent.PERMISSION_CHECK_FAILED, req, {
        reason: 'INVALID_ROLE',
        userRole,
      });
      res.status(403).json({ success: false, error: 'Forbidden: Invalid user role' });
      return;
    }

    const missingPermissions = requiredPermissions.filter(
      (perm) => !roleHasPermission(userRole, perm)
    );

    if (missingPermissions.length > 0) {
      logAuthAudit(AuthAuditEvent.PERMISSION_CHECK_FAILED, req, {
        missingPermissions,
        requiredPermissions,
        userRole,
      });
      res.status(403).json({
        success: false,
        error: 'Forbidden: Missing required permission',
      });
      return;
    }

    logAuthAudit(AuthAuditEvent.ACCESS_GRANTED, req, {
      evaluated: 'permission',
      requiredPermissions,
    });
    next();
  };
}
