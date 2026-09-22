import { prisma, rbacRepository } from '@repo/database';
import { AppPermission, AppRole, getEffectivePermissions } from '@repo/schemas';

export class RBACService {
  /**
   * Resolves roles for a user.
   * Priority:
   * 1. Relational DB roles (UserRole -> Role)
   * 2. Fallback to user.plan mapped to AppRole
   */
  static async getUserRoles(userId: string): Promise<AppRole[]> {
    try {
      const dbRoles = await rbacRepository.getUserRoles(userId);
      if (dbRoles && dbRoles.length > 0) {
        return dbRoles;
      }
    } catch (error) {
      console.warn(`[RBAC] Failed to load DB roles for user ${userId}, using fallback:`, error);
    }

    // Fallback: Plan-derived role
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { plan: true },
    });

    const fallbackRole = (user?.plan?.toUpperCase() || 'FREE') as AppRole;
    return [fallbackRole];
  }

  /**
   * Resolves effective permissions for a user.
   * Priority:
   * 1. Direct permissions from DB via RolePermission join
   * 2. In-memory schema fallback matrix based on resolved roles
   */
  static async getUserPermissions(userId: string): Promise<AppPermission[]> {
    try {
      const dbPermissions = await rbacRepository.getUserPermissions(userId);
      if (dbPermissions && dbPermissions.length > 0) {
        return dbPermissions;
      }
    } catch (error) {
      console.warn(
        `[RBAC] Failed to fetch DB permissions for ${userId}, using static fallback:`,
        error
      );
    }

    // Fallback to static schema matrix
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
