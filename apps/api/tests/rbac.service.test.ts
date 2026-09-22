import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RBACService } from '../src/services/rbac.service.js';
import { rbacRepository, prisma } from '@repo/database';
import { PERMISSIONS } from '@repo/schemas';

describe('RBACService (DB-backed with Schema Fallback)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns DB permissions when rbacRepository resolves records', async () => {
    vi.spyOn(rbacRepository, 'getUserPermissions').mockResolvedValue([
      PERMISSIONS.SESSIONS_READ,
      PERMISSIONS.AUDIT_READ,
    ]);

    const perms = await RBACService.getUserPermissions('usr-123');
    expect(perms).toEqual([PERMISSIONS.SESSIONS_READ, PERMISSIONS.AUDIT_READ]);
  });

  it('falls back to user plan and schema matrix when DB returns empty permissions', async () => {
    vi.spyOn(rbacRepository, 'getUserPermissions').mockResolvedValue([]);
    vi.spyOn(rbacRepository, 'getUserRoles').mockResolvedValue([]);
    vi.spyOn(prisma.user, 'findUnique').mockResolvedValue({ plan: 'ADMIN' } as any);

    const hasAudit = await RBACService.hasPermission('usr-fallback', PERMISSIONS.AUDIT_READ);
    expect(hasAudit).toBe(true);

    const hasExport = await RBACService.hasPermission('usr-fallback', PERMISSIONS.AUDIT_EXPORT);
    expect(hasExport).toBe(false); // ADMIN does not have AUDIT_EXPORT in fallback matrix
  });

  it('gracefully recovers using fallback when rbacRepository throws an error', async () => {
    vi.spyOn(rbacRepository, 'getUserPermissions').mockRejectedValue(new Error('Connection error'));
    vi.spyOn(rbacRepository, 'getUserRoles').mockRejectedValue(new Error('Connection error'));
    vi.spyOn(prisma.user, 'findUnique').mockResolvedValue({ plan: 'FREE' } as any);

    const hasSessions = await RBACService.hasPermission('usr-err', PERMISSIONS.SESSIONS_READ);
    expect(hasSessions).toBe(true);

    const hasAudit = await RBACService.hasPermission('usr-err', PERMISSIONS.AUDIT_READ);
    expect(hasAudit).toBe(false);
  });
});
