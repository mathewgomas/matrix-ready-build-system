import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { Permissions, ALL_PERMISSIONS, isValidPermission } from '../src/auth/permissions.js';
import {
  Roles,
  ALL_ROLES,
  isValidRole,
  roleHasPermission,
  getPermissionsForRole,
} from '../src/auth/roles.js';
import { requireRole, requirePermission } from '../src/middleware/authorize.js';

// ─── 1. PERMISSION CATALOG TESTS ─────────────────────────────────────────────

describe('RBAC - Permission Catalog', () => {
  it('contains all expected canonical permissions', () => {
    expect(Permissions.GOVERNANCE_VIEW).toBe('governance:view');
    expect(Permissions.GOVERNANCE_ADMIN).toBe('governance:admin');
    expect(Permissions.USER_VIEW).toBe('user:view');
    expect(Permissions.USER_MANAGE).toBe('user:manage');
    expect(Permissions.ROLE_VIEW).toBe('role:view');
    expect(Permissions.ROLE_ASSIGN).toBe('role:assign');
    expect(Permissions.AUDIT_VIEW).toBe('audit:view');
  });

  it('validates permissions correctly with isValidPermission', () => {
    for (const perm of ALL_PERMISSIONS) {
      expect(isValidPermission(perm)).toBe(true);
    }
    expect(isValidPermission('governance:delete')).toBe(false);
    expect(isValidPermission('invalid:permission')).toBe(false);
    expect(isValidPermission('')).toBe(false);
  });
});

// ─── 2. STATIC ROLE MATRIX TESTS ──────────────────────────────────────────────

describe('RBAC - Static Role Matrix & Inheritance', () => {
  it('validates system roles correctly with isValidRole', () => {
    for (const role of ALL_ROLES) {
      expect(isValidRole(role)).toBe(true);
    }
    expect(isValidRole('SUPERADMIN')).toBe(false);
    expect(isValidRole('GUEST')).toBe(false);
    expect(isValidRole('')).toBe(false);
  });

  describe('FREE Role', () => {
    it('grants base profile viewing only', () => {
      expect(roleHasPermission(Roles.FREE, Permissions.USER_VIEW)).toBe(true);
    });

    it('denies governance, audit, and admin permissions', () => {
      expect(roleHasPermission(Roles.FREE, Permissions.GOVERNANCE_VIEW)).toBe(false);
      expect(roleHasPermission(Roles.FREE, Permissions.GOVERNANCE_ADMIN)).toBe(false);
      expect(roleHasPermission(Roles.FREE, Permissions.AUDIT_VIEW)).toBe(false);
      expect(roleHasPermission(Roles.FREE, Permissions.USER_MANAGE)).toBe(false);
      expect(roleHasPermission(Roles.FREE, Permissions.ROLE_VIEW)).toBe(false);
      expect(roleHasPermission(Roles.FREE, Permissions.ROLE_ASSIGN)).toBe(false);
    });
  });

  describe('PRO Role', () => {
    it('grants read-only access to governance, audit, and user views', () => {
      expect(roleHasPermission(Roles.PRO, Permissions.USER_VIEW)).toBe(true);
      expect(roleHasPermission(Roles.PRO, Permissions.GOVERNANCE_VIEW)).toBe(true);
      expect(roleHasPermission(Roles.PRO, Permissions.AUDIT_VIEW)).toBe(true);
    });

    it('denies administrative and mutating actions', () => {
      expect(roleHasPermission(Roles.PRO, Permissions.GOVERNANCE_ADMIN)).toBe(false);
      expect(roleHasPermission(Roles.PRO, Permissions.USER_MANAGE)).toBe(false);
      expect(roleHasPermission(Roles.PRO, Permissions.ROLE_VIEW)).toBe(false);
      expect(roleHasPermission(Roles.PRO, Permissions.ROLE_ASSIGN)).toBe(false);
    });
  });

  describe('ADMIN Role', () => {
    it('grants all permissions in the catalog', () => {
      const adminPerms = getPermissionsForRole(Roles.ADMIN);
      for (const perm of ALL_PERMISSIONS) {
        expect(adminPerms.has(perm)).toBe(true);
        expect(roleHasPermission(Roles.ADMIN, perm)).toBe(true);
      }
    });
  });

  it('returns an empty set for unknown roles', () => {
    // @ts-expect-error Testing invalid runtime inputs
    const perms = getPermissionsForRole('NON_EXISTENT');
    expect(perms.size).toBe(0);
  });
});

// ─── 3. AUTHORIZATION MIDDLEWARE TESTS ────────────────────────────────────────

describe('RBAC - Authorization Middleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let next: NextFunction;
  let statusMock: ReturnType<typeof vi.fn>;
  let jsonMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    statusMock = vi.fn().mockReturnThis();
    jsonMock = vi.fn().mockReturnThis();
    next = vi.fn();

    mockReq = {
      ip: '127.0.0.1',
      method: 'GET',
      originalUrl: '/api/test',
      headers: {},
    };

    mockRes = {
      status: statusMock as unknown as Response['status'],
      json: jsonMock as unknown as Response['json'],
    };

    // Suppress expected console.info output from audit logging during tests
    vi.spyOn(console, 'info').mockImplementation(() => {});
  });

  describe('requireRole()', () => {
    it('returns 401 when req.user is missing (unauthenticated)', () => {
      mockReq.user = undefined;

      const middleware = requireRole(Roles.ADMIN);
      middleware(mockReq as Request, mockRes as Response, next);

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: 'Authentication required',
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 403 when user role is not permitted', () => {
      mockReq.user = { id: 'u1', role: Roles.FREE };

      const middleware = requireRole(Roles.ADMIN);
      middleware(mockReq as Request, mockRes as Response, next);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: 'Forbidden: Insufficient role permissions',
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 403 when user has an invalid/unrecognized role', () => {
      mockReq.user = { id: 'u1', role: 'INVALID_ROLE' };

      const middleware = requireRole(Roles.ADMIN);
      middleware(mockReq as Request, mockRes as Response, next);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });

    it('calls next() when user has the allowed role', () => {
      mockReq.user = { id: 'u1', role: Roles.ADMIN };

      const middleware = requireRole(Roles.ADMIN);
      middleware(mockReq as Request, mockRes as Response, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('calls next() when user matches one of multiple accepted roles', () => {
      mockReq.user = { id: 'u1', role: Roles.PRO };

      const middleware = requireRole(Roles.PRO, Roles.ADMIN);
      middleware(mockReq as Request, mockRes as Response, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(statusMock).not.toHaveBeenCalled();
    });
  });

  describe('requirePermission()', () => {
    it('returns 401 when req.user is missing', () => {
      mockReq.user = undefined;

      const middleware = requirePermission(Permissions.GOVERNANCE_VIEW);
      middleware(mockReq as Request, mockRes as Response, next);

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: 'Authentication required',
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 403 when user lacks required permission', () => {
      mockReq.user = { id: 'u1', role: Roles.FREE };

      const middleware = requirePermission(Permissions.GOVERNANCE_VIEW);
      middleware(mockReq as Request, mockRes as Response, next);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: 'Forbidden: Missing required permission',
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 403 when user has only a subset of multiple required permissions', () => {
      mockReq.user = { id: 'u1', role: Roles.PRO };

      // PRO has GOVERNANCE_VIEW, but NOT GOVERNANCE_ADMIN
      const middleware = requirePermission(
        Permissions.GOVERNANCE_VIEW,
        Permissions.GOVERNANCE_ADMIN
      );
      middleware(mockReq as Request, mockRes as Response, next);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });

    it('calls next() when user role provides all required permissions', () => {
      mockReq.user = { id: 'u1', role: Roles.ADMIN };

      const middleware = requirePermission(
        Permissions.GOVERNANCE_VIEW,
        Permissions.GOVERNANCE_ADMIN
      );
      middleware(mockReq as Request, mockRes as Response, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('calls next() for PRO user accessing read-only permissions', () => {
      mockReq.user = { id: 'u2', role: Roles.PRO };

      const middleware = requirePermission(Permissions.GOVERNANCE_VIEW);
      middleware(mockReq as Request, mockRes as Response, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(statusMock).not.toHaveBeenCalled();
    });
  });
});
