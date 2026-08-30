import 'dotenv/config';
import { prisma } from '../src/index';
import bcrypt from 'bcryptjs';

async function main() {
  const usersToSeed = [
    {
      email: process.env.E2E_FREE_EMAIL || 'free@demo.com',
      password: process.env.E2E_FREE_PASSWORD || '123456',
      name: 'Free Demo User',
      plan: 'FREE',
    },
    {
      email: process.env.E2E_PRO_EMAIL || 'pro@demo.com',
      password: process.env.E2E_PRO_PASSWORD || '123456',
      name: 'Pro Demo User',
      plan: 'PRO',
    },
    {
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User',
      plan: 'FREE',
    },
    {
      email: 'free@example.com',
      password: 'password123',
      name: 'Free User',
      plan: 'FREE',
    },
    {
      email: 'pro@example.com',
      password: 'password123',
      name: 'Pro User',
      plan: 'PRO',
    },
  ];

  for (const u of usersToSeed) {
    const hashedPassword = await bcrypt.hash(u.password, 10);
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        password: hashedPassword,
        plan: u.plan,
        name: u.name,
      },
      create: {
        email: u.email,
        password: hashedPassword,
        name: u.name,
        plan: u.plan,
      },
    });
    console.log(`✅ Seeded user: ${user.email} (${user.plan})`);
  }
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
