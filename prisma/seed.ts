import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const connectionString = process.env.DATABASE_URL;
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Seeding QualityMetric data...');

  const sampleWeeks = [
    {
      week: '2026-W28',
      buildPass: true,
      lintPass: true,
      e2ePass: true,
      coverage: 84.5,
      commits: 42,
      testStatus: 'PASSED',
      buildStatus: 'SUCCESS',
      createdAt: new Date('2026-07-06T10:00:00Z'),
    },
    {
      week: '2026-W29',
      buildPass: true,
      lintPass: true,
      e2ePass: false,
      coverage: 82.1,
      commits: 38,
      testStatus: 'FAILED (1 E2E)',
      buildStatus: 'SUCCESS',
      createdAt: new Date('2026-07-13T10:00:00Z'),
    },
    {
      week: '2026-W30',
      buildPass: true,
      lintPass: true,
      e2ePass: true,
      coverage: 85.0,
      commits: 51,
      testStatus: 'PASSED',
      buildStatus: 'SUCCESS',
      createdAt: new Date('2026-07-20T10:00:00Z'),
    },
    {
      week: '2026-W31',
      buildPass: false,
      lintPass: false,
      e2ePass: false,
      coverage: 81.3,
      commits: 29,
      testStatus: 'ABORTED',
      buildStatus: 'FAILED',
      createdAt: new Date('2026-07-27T10:00:00Z'),
    },
    {
      week: '2026-W32',
      buildPass: true,
      lintPass: true,
      e2ePass: true,
      coverage: 86.8,
      commits: 64,
      testStatus: 'PASSED',
      buildStatus: 'SUCCESS',
      createdAt: new Date('2026-08-03T10:00:00Z'),
    },
    {
      week: '2026-W33',
      buildPass: true,
      lintPass: true,
      e2ePass: true,
      coverage: 87.5,
      commits: 48,
      testStatus: 'PASSED',
      buildStatus: 'SUCCESS',
      createdAt: new Date('2026-08-10T10:00:00Z'),
    },
    {
      week: '2026-W34',
      buildPass: true,
      lintPass: true,
      e2ePass: true,
      coverage: 88.2,
      commits: 55,
      testStatus: 'PASSED',
      buildStatus: 'SUCCESS',
      createdAt: new Date('2026-08-17T10:00:00Z'),
    },
  ];

  for (const metric of sampleWeeks) {
    await prisma.qualityMetric.upsert({
      where: { week: metric.week },
      update: metric,
      create: metric,
    });
  }

  console.log('✅ Seed complete: 7 weekly QualityMetric records created.');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
