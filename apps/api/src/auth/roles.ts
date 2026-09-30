import { Permissions, Permission } from './permissions.js';

export const Roles = {
  FREE: 'FREE',
  PRO: 'PRO',
  ADMIN: 'ADMIN',
} as const;

export type Role = (typeof Roles)[keyof typeof Roles];

export const ALL_ROLES: readonly Role[] = Object.freeze(Object.values(Roles));

export function isValidRole(value: string): value is Role {
  return ALL_ROLES.includes(value as Role);
}

/**
 * Static Role-Permission Mapping
 * - FREE: Base access only
 * - PRO: Read-only governance & metrics
 * - ADMIN: Unrestricted administration
 */
export const ROLE_PERMISSIONS: Readonly<Record<Role, ReadonlySet<Permission>>> = {
  [Roles.FREE]: new Set<Permission>([Permissions.USER_VIEW]),
  [Roles.PRO]: new Set<Permission>([
    Permissions.USER_VIEW,
    Permissions.GOVERNANCE_VIEW,
    Permissions.AUDIT_VIEW,
  ]),
  [Roles.ADMIN]: new Set<Permission>([
    Permissions.USER_VIEW,
    Permissions.USER_MANAGE,
    Permissions.GOVERNANCE_VIEW,
    Permissions.GOVERNANCE_ADMIN,
    Permissions.ROLE_VIEW,
    Permissions.ROLE_ASSIGN,
    Permissions.AUDIT_VIEW,
  ]),
};

export function getPermissionsForRole(role: Role): ReadonlySet<Permission> {
  return ROLE_PERMISSIONS[role] ?? new Set<Permission>();
}

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return getPermissionsForRole(role).has(permission);
}
