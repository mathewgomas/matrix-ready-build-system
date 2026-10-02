import { prisma } from '@repo/database';
import bcrypt from 'bcryptjs';

const password = await bcrypt.hash('123456', 10);

await prisma.user.upsert({
  where: {
    email: 'admin@qualityops.io',
  },
  update: {
    role: 'ADMIN',
    password,
  },
  create: {
    email: 'admin@qualityops.io',
    password,
    name: 'E2E Admin',
    role: 'ADMIN',
  },
});

console.log('✅ Admin user seeded with role ADMIN');

await prisma.$disconnect();
