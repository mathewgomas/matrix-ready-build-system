import { prisma } from '@repo/database';
import bcrypt from 'bcryptjs';

const password = await bcrypt.hash('password123', 10);

await prisma.user.upsert({
  where: {
    email: 'admin@qualityops.io',
  },
  update: {},
  create: {
    email: 'admin@qualityops.io',
    password,
    name: 'E2E Admin',
  },
});

console.log('✅ User seeded');

await prisma.$disconnect();
