import { prisma } from '../index.js';
import type { AppPermission, AppRole } from '@repo/schemas';

export class RbacRepository {
  /**
   * Retrieves all roles assigned to a user via UserRole -> Role.
   */
  async getUserRoles(userId: string): Promise<AppRole[]> {
    const userRoles = await prisma.userRole.findMany({
      where: { userId },
      include: {
        role: true,
      },
    });

    return userRoles.map((ur) => ur.role.name as AppRole);
  }

  /**
   * Retrieves all deduplicated permissions for a user via:
   * User -> UserRole -> Role -> RolePermission -> Permission
   */
  async getUserPermissions(userId: string): Promise<AppPermission[]> {
    const userRoles = await prisma.userRole.findMany({
      where: { userId },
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
    });

    const permissions = new Set<AppPermission>();

    for (const ur of userRoles) {
      for (const rp of ur.role.permissions) {
        if (rp.permission?.key) {
          permissions.add(rp.permission.key as AppPermission);
        }
      }
    }

    return Array.from(permissions);
  }

  /**
   * Assigns a role to a user by role name.
   */
  async assignRole(userId: string, roleName: AppRole | string) {
    const role = await prisma.role.findUniqueOrThrow({
      where: { name: roleName },
    });

    return prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId,
          roleId: role.id,
        },
      },
      update: {},
      create: {
        userId,
        roleId: role.id,
      },
      include: {
        role: true,
      },
    });
  }

  /**
   * Removes a role from a user by role name.
   */
  async removeRole(userId: string, roleName: AppRole | string): Promise<any> {
    const role = await prisma.role.findUnique({
      where: { name: roleName },
    });

    if (!role) {
      return { count: 0 };
    }

    return prisma.userRole.deleteMany({
      where: {
        userId,
        roleId: role.id,
      },
    });
  }

  /**
   * Lists all system roles with assigned permission counts.
   */
  async listRoles() {
    return prisma.role.findMany({
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
        _count: {
          select: { users: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Lists all registered system permissions.
   */
  async listPermissions() {
    return prisma.permission.findMany({
      orderBy: { key: 'asc' },
    });
  }
}

export const rbacRepository = new RbacRepository();
