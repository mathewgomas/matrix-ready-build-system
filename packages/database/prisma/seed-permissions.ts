import { prisma } from '../src/index.js';
import { PERMISSIONS, ROLE_PERMISSIONS, AppRole, AppPermission } from '../../schemas/src/index.js';

interface PermissionMeta {
  key: AppPermission;
  description: string;
}

const PERMISSION_DEFINITIONS: PermissionMeta[] = [
  { key: PERMISSIONS.SESSIONS_READ, description: 'View active authenticated user sessions' },
  {
    key: PERMISSIONS.SESSIONS_REVOKE,
    description: 'Revoke single or family refresh tokens and active sessions',
  },
  {
    key: PERMISSIONS.AUDIT_READ,
    description: 'Inspect audit trail logs and actor security telemetry',
  },
  { key: PERMISSIONS.AUDIT_EXPORT, description: 'Download compliance audit evidence packages' },
  {
    key: PERMISSIONS.POLICIES_READ,
    description: 'View AI governance and compliance security policies',
  },
  {
    key: PERMISSIONS.POLICIES_WRITE,
    description: 'Create, update, and manage compliance policies',
  },
  {
    key: PERMISSIONS.POLICIES_SUBMIT,
    description: 'Submit draft policies for review',
  },
  {
    key: PERMISSIONS.POLICIES_REVIEW,
    description: 'Review assigned policy approval stages',
  },
  {
    key: PERMISSIONS.POLICIES_APPROVE,
    description: 'Approve or reject policies in review',
  },
  {
    key: PERMISSIONS.POLICIES_PUBLISH,
    description: 'Publish and activate approved policies',
  },
  {
    key: PERMISSIONS.ROLES_ASSIGN,
    description: 'Assign or revoke roles and capabilities across users',
  },
];

async function seedPermissions() {
  console.log('[RBAC Seed] 1. Upserting granular permissions...');

  for (const perm of PERMISSION_DEFINITIONS) {
    const record = await prisma.permission.upsert({
      where: { key: perm.key },
      update: { description: perm.description },
      create: {
        key: perm.key,
        description: perm.description,
      },
    });
    console.log(`  ✓ Permission [${record.key}] verified`);
  }

  console.log('[RBAC Seed] 2. Upserting system roles and mapping permissions...');

  const roleNames = Object.keys(ROLE_PERMISSIONS) as AppRole[];

  for (const roleName of roleNames) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: { description: `Default system role for ${roleName}` },
      create: {
        name: roleName,
        description: `Default system role for ${roleName}`,
      },
    });

    const targetPermissions = ROLE_PERMISSIONS[roleName];

    for (const permKey of targetPermissions) {
      const permission = await prisma.permission.findUniqueOrThrow({
        where: { key: permKey },
      });

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: permission.id,
        },
      });
    }

    console.log(
      `  ✓ Role [${role.name}] configured with ${targetPermissions.length} permission(s)`
    );
  }

  console.log('[RBAC Seed] ✅ Seed completed successfully.');
}

seedPermissions()
  .catch((err) => {
    console.error('[RBAC Seed] ❌ Failed to seed permissions:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
