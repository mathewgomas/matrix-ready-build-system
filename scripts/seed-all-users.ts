import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://myapp_user:password123@127.0.0.1:5432/myapp?schema=public&sslmode=disable';
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const password = await bcrypt.hash('123456', 10);

  // 1. Ensure roles exist if Role table is defined
  const roleNames = ['FREE', 'PRO', 'ADMIN'];
  for (const name of roleNames) {
    try {
      await (prisma as any).role.upsert({
        where: { name },
        update: {},
        create: { name },
      });
    } catch {
      // Role model might use different key or not exist
    }
  }

  // 2. Define test users expected by Playwright E2E
  const users = [
    { email: 'free@qualityops.io', name: 'Free User', plan: 'FREE', role: 'FREE' },
    { email: 'pro@qualityops.io', name: 'Pro User', plan: 'PRO', role: 'PRO' },
    { email: 'admin@qualityops.io', name: 'Admin User', plan: 'ADMIN', role: 'ADMIN' },
  ];

  for (const u of users) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        password,
        plan: u.plan,
      },
      create: {
        email: u.email,
        name: u.name,
        password,
        plan: u.plan,
      },
    });

    // Link user role if UserRole model exists
    try {
      const roleRecord = await (prisma as any).role.findUnique({ where: { name: u.role } });
      if (roleRecord) {
        await (prisma as any).userRole.upsert({
          where: {
            userId_roleId: {
              userId: user.id,
              roleId: roleRecord.id,
            },
          },
          update: {},
          create: {
            userId: user.id,
            roleId: roleRecord.id,
          },
        });
      }
    } catch {
      // Fallback if schema does not link via join table
    }

    console.log(`✅ Seeded test user: ${user.email} (Plan: ${user.plan})`);
  }
}

main()
  .catch((e) => {
    console.error('Failed to seed test users:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
