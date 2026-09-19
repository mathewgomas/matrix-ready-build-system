import { prisma } from '../src/index.js';
import { PERMISSIONS, ROLE_PERMISSIONS, AppRole } from '../../schemas/src/index.js';

async function main() {
  console.log('Seeding RBAC capabilities and role matrix...');

  // 1. Upsert all defined capabilities
  for (const [name, key] of Object.entries(PERMISSIONS)) {
    await prisma.permission.upsert({
      where: { key },
      update: {},
      create: {
        key,
        description: `Capability ${key} (${name})`,
      },
    });
  }

  // 2. Upsert roles and bind their permissions
  for (const roleKey of Object.keys(ROLE_PERMISSIONS) as AppRole[]) {
    const role = await prisma.role.upsert({
      where: { name: roleKey },
      update: {},
      create: {
        name: roleKey,
        description: `Default system role for ${roleKey}`,
      },
    });

    const targetPermissions = ROLE_PERMISSIONS[roleKey];
    for (const permKey of targetPermissions) {
      const permRecord = await prisma.permission.findUniqueOrThrow({
        where: { key: permKey },
      });

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permRecord.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: permRecord.id,
        },
      });
    }
  }

  console.log('✅ RBAC permissions matrix seeded successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
