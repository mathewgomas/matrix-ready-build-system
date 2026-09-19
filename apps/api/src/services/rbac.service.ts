import { prisma } from '@repo/database';
import { AppPermission, AppRole, getEffectivePermissions } from '@repo/schemas';

export class RBACService {
  /**
   * Retrieves all assigned roles for a user.
   * If no relational UserRole records exist, falls back to the user's base plan.
   */
  static async getUserRoles(userId: string): Promise<AppRole[]> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        roles: {
          include: {
            role: true,
          },
        },
      },
    });

    if (!user) {
      return [];
    }

    if (user.roles && user.roles.length > 0) {
      return user.roles.map((ur) => ur.role.name as AppRole);
    }

    const fallbackRole = (user.plan?.toUpperCase() || 'FREE') as AppRole;
    return [fallbackRole];
  }

  /**
   * Resolves the deduplicated list of effective permissions for a user.
   */
  static async getUserPermissions(userId: string): Promise<AppPermission[]> {
    const roles = await this.getUserRoles(userId);
    return getEffectivePermissions(roles);
  }

  /**
   * Evaluates if a given user holds the required capability.
   */
  static async hasPermission(userId: string, permission: AppPermission): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);
    return permissions.includes(permission);
  }
}
