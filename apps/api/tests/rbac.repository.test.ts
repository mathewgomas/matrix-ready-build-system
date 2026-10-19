import { describe, it, expect, vi, beforeEach } from 'vitest';
import { rbacRepository, prisma } from '@repo/database';

describe('RbacRepository', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('getUserRoles maps user_roles to role names', async () => {
    vi.spyOn(prisma.userRole, 'findMany').mockResolvedValue([
      {
        userId: 'u1',
        roleId: 'r1',
        assignedAt: new Date(),
        role: {
          id: 'r1',
          name: 'ADMIN',
          description: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
    ] as any);

    const roles = await rbacRepository.getUserRoles('u1');
    expect(roles).toEqual(['ADMIN']);
  });

  it('getUserPermissions flattens and deduplicates permissions across roles', async () => {
    vi.spyOn(prisma.userRole, 'findMany').mockResolvedValue([
      {
        userId: 'u1',
        roleId: 'r1',
        assignedAt: new Date(),
        role: {
          permissions: [
            { permission: { key: 'sessions:read' } },
            { permission: { key: 'audit:read' } },
          ],
        },
      },
      {
        userId: 'u1',
        roleId: 'r2',
        assignedAt: new Date(),
        role: {
          permissions: [
            { permission: { key: 'audit:read' } },
            { permission: { key: 'policies:read' } },
          ],
        },
      },
    ] as any);

    const perms = await rbacRepository.getUserPermissions('u1');
    expect(perms).toHaveLength(3);
    expect(perms).toContain('sessions:read');
    expect(perms).toContain('audit:read');
    expect(perms).toContain('policies:read');
  });

  it('assignRole finds the role and upserts userRole', async () => {
    vi.spyOn(prisma.role, 'findUniqueOrThrow').mockResolvedValue({
      id: 'role-admin',
      name: 'ADMIN',
    } as any);
    const upsertSpy = vi
      .spyOn(prisma.userRole, 'upsert')
      .mockResolvedValue({ userId: 'u1', roleId: 'role-admin' } as any);

    await rbacRepository.assignRole('u1', 'ADMIN');

    expect(upsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId_roleId: { userId: 'u1', roleId: 'role-admin' } },
      })
    );
  });

  it('removeRole deletes the userRole association', async () => {
    vi.spyOn(prisma.role, 'findUnique').mockResolvedValue({
      id: 'role-admin',
      name: 'ADMIN',
    } as any);
    const deleteSpy = vi.spyOn(prisma.userRole, 'deleteMany').mockResolvedValue({ count: 1 });

    const result = await rbacRepository.removeRole('u1', 'ADMIN');

    expect(deleteSpy).toHaveBeenCalledWith({
      where: { userId: 'u1', roleId: 'role-admin' },
    });
    expect(result.count).toBe(1);
  });
});
