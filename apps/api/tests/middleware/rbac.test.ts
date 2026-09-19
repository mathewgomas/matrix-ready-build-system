import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { requirePermission } from '../../src/middleware/rbac.middleware.js';
import { RBACService } from '../../src/services/rbac.service.js';
import { PERMISSIONS } from '@repo/schemas';

describe('RBAC Middleware (requirePermission)', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;
  let statusMock: any;
  let jsonMock: any;

  beforeEach(() => {
    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });
    mockRes = {
      status: statusMock,
      json: jsonMock,
    };
    mockNext = vi.fn();
  });

  it('returns 401 if user is unauthenticated', async () => {
    mockReq = {};
    const middleware = requirePermission(PERMISSIONS.SESSIONS_REVOKE);

    await middleware(mockReq as Request, mockRes as Response, mockNext);

    expect(statusMock).toHaveBeenCalledWith(401);
    expect(jsonMock).toHaveBeenCalledWith({ error: 'Unauthorized' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('returns 403 when user lacks required permission', async () => {
    mockReq = { user: { id: 'user_free_123' } as any };
    vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(false);

    const middleware = requirePermission(PERMISSIONS.SESSIONS_REVOKE);
    await middleware(mockReq as Request, mockRes as Response, mockNext);

    expect(statusMock).toHaveBeenCalledWith(403);
    expect(jsonMock).toHaveBeenCalledWith({
      error: 'Forbidden: Insufficient permissions',
      required: PERMISSIONS.SESSIONS_REVOKE,
    });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('calls next() when user holds required permission', async () => {
    mockReq = { user: { id: 'user_admin_456' } as any };
    vi.spyOn(RBACService, 'hasPermission').mockResolvedValue(true);

    const middleware = requirePermission(PERMISSIONS.SESSIONS_REVOKE);
    await middleware(mockReq as Request, mockRes as Response, mockNext);

    expect(mockNext).toHaveBeenCalledTimes(1);
    expect(statusMock).not.toHaveBeenCalled();
  });
});
