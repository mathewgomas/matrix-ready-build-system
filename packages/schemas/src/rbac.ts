export const PERMISSIONS = {
  SESSIONS_READ: 'sessions:read',
  SESSIONS_REVOKE: 'sessions:revoke',

  AUDIT_READ: 'audit:read',
  AUDIT_EXPORT: 'audit:export',

  POLICIES_READ: 'policies:read',
  POLICIES_WRITE: 'policies:write',
  POLICIES_SUBMIT: 'policies:submit',
  POLICIES_REVIEW: 'policies:review',
  POLICIES_APPROVE: 'policies:approve',
  POLICIES_PUBLISH: 'policies:publish',

  ROLES_ASSIGN: 'roles:assign',
} as const;

export type AppPermission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export type AppRole = 'FREE' | 'PRO' | 'ADMIN' | 'SUPERADMIN';

export const ROLE_PERMISSIONS: Record<AppRole, AppPermission[]> = {
  FREE: [PERMISSIONS.SESSIONS_READ],

  PRO: [PERMISSIONS.SESSIONS_READ],

  ADMIN: [
    PERMISSIONS.SESSIONS_READ,
    PERMISSIONS.SESSIONS_REVOKE,
    PERMISSIONS.AUDIT_READ,
    PERMISSIONS.POLICIES_READ,
    PERMISSIONS.POLICIES_WRITE,
    PERMISSIONS.POLICIES_SUBMIT,
    PERMISSIONS.POLICIES_REVIEW,
    PERMISSIONS.POLICIES_APPROVE,
  ],

  SUPERADMIN: [
    PERMISSIONS.SESSIONS_READ,
    PERMISSIONS.SESSIONS_REVOKE,
    PERMISSIONS.AUDIT_READ,
    PERMISSIONS.AUDIT_EXPORT,
    PERMISSIONS.POLICIES_READ,
    PERMISSIONS.POLICIES_WRITE,
    PERMISSIONS.POLICIES_SUBMIT,
    PERMISSIONS.POLICIES_REVIEW,
    PERMISSIONS.POLICIES_APPROVE,
    PERMISSIONS.POLICIES_PUBLISH,
    PERMISSIONS.ROLES_ASSIGN,
  ],
};

export function roleHasPermission(role: AppRole, permission: AppPermission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function getRolePermissions(role: AppRole): AppPermission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function getEffectivePermissions(roles: AppRole[]): AppPermission[] {
  return [...new Set(roles.flatMap((role) => ROLE_PERMISSIONS[role] ?? []))];
}
