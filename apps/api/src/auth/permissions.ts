export const Permissions = {
  GOVERNANCE_VIEW: 'governance:view',
  GOVERNANCE_ADMIN: 'governance:admin',
  USER_VIEW: 'user:view',
  USER_MANAGE: 'user:manage',
  ROLE_VIEW: 'role:view',
  ROLE_ASSIGN: 'role:assign',
  AUDIT_VIEW: 'audit:view',
} as const;

export type Permission = (typeof Permissions)[keyof typeof Permissions];

export const ALL_PERMISSIONS: readonly Permission[] = Object.freeze(Object.values(Permissions));

export function isValidPermission(value: string): value is Permission {
  return ALL_PERMISSIONS.includes(value as Permission);
}
