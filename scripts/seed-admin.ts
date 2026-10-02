import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('123456', 10);

  const user = await prisma.user.upsert({
    where: {
      email: 'admin@qualityops.io',
    },
    update: {
      password,
      role: 'ADMIN',
    },
    create: {
      email: 'admin@qualityops.io',
      password,
      name: 'E2E Admin',
      role: 'ADMIN',
    },
  });

  console.log(`✅ Seeded admin user: ${user.email} (Role: ${user.role})`);
}

main()
  .catch((e) => {
    console.error('Failed to seed admin user:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
