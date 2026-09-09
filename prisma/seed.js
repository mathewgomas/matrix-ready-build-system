import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import prisma from '../apps/api/src/lib/prisma.js';

async function main() {
  const hashedPassword = await bcrypt.hash('password123', 10);

  const freeUser = await prisma.user.upsert({
    where: { email: 'free@demo.com' },
    update: {
      password: hashedPassword,
      plan: 'FREE',
    },
    create: {
      email: 'free@demo.com',
      password: hashedPassword,
      name: 'Free User',
      plan: 'FREE',
    },
  });

  const proUser = await prisma.user.upsert({
    where: { email: 'pro@demo.com' },
    update: {
      password: hashedPassword,
      plan: 'PRO',
    },
    create: {
      email: 'pro@demo.com',
      password: hashedPassword,
      name: 'Pro User',
      plan: 'PRO',
    },
  });

  console.log('✅ Seeded users');

  const now = Date.now();
  const sampleLogs = [];
  for (const user of [freeUser, proUser]) {
    for (let i = 0; i < 20; i++) {
      sampleLogs.push({
        id: `${user.id}-log-${i}`,
        model: i % 2 === 0 ? 'gpt-4' : 'claude-3',
        method: 'POST',
        path: '/api/chat/completions',
        status: 200,
        latencyMs: 200 + Math.floor(Math.random() * 800),
        inputTok: 100 + Math.floor(Math.random() * 400),
        outputTok: 50 + Math.floor(Math.random() * 200),
        createdAt: new Date(now - i * 60 * 60 * 1000),
      });
    }
  }

  await prisma.requestLog.deleteMany({
    where: { id: { in: sampleLogs.map((l) => l.id) } },
  });
  await prisma.requestLog.createMany({ data: sampleLogs });

  console.log('✅ Seeded request logs');
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
