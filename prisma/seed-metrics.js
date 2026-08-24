require('dotenv').config({ path: '.env' });
require('dotenv').config({ path: 'apps/api/.env' });

const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('❌ Error: DATABASE_URL is not defined in .env or apps/api/.env');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false,
  },
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Seeding quality metrics...');

  // 1. Seed System Metrics
  await prisma.systemMetric.createMany({
    data: [
      {
        serviceName: 'api-gateway',
        uptimePercent: 99.98,
        responseTimeMs: 112,
        errorRate: 0.12,
        status: 'HEALTHY',
      },
      {
        serviceName: 'auth-service',
        uptimePercent: 100.0,
        responseTimeMs: 84,
        errorRate: 0.02,
        status: 'HEALTHY',
      },
      {
        serviceName: 'ai-orchestrator',
        uptimePercent: 98.45,
        responseTimeMs: 1240,
        errorRate: 1.55,
        status: 'WARNING',
      },
    ],
  });

  // 2. Seed User Metrics
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  await prisma.userMetric.upsert({
    where: { date: today },
    update: {},
    create: {
      newRegistrations: 148,
      loginSuccess: 3420,
      failedLogins: 42,
      activeUsers: 2150,
      retentionRate: 84.5,
      conversionRate: 6.2,
    },
  });

  // 3. Seed AI Metrics
  await prisma.aIMetric.createMany({
    data: [
      {
        provider: 'OPENAI',
        model: 'gpt-4o',
        requests: 1200,
        tokens: 450000,
        successCount: 1195,
        failureCount: 5,
        latencyMs: 1200,
        cost: 4.5,
      },
      {
        provider: 'ANTHROPIC',
        model: 'claude-3-5-sonnet',
        requests: 950,
        tokens: 380000,
        successCount: 942,
        failureCount: 8,
        latencyMs: 1400,
        cost: 3.8,
      },
      {
        provider: 'GEMINI',
        model: 'gemini-1.5-pro',
        requests: 1400,
        tokens: 620000,
        successCount: 1385,
        failureCount: 15,
        latencyMs: 950,
        cost: 2.1,
      },
    ],
  });

  // 4. Seed Billing Metrics
  await prisma.billingMetric.upsert({
    where: { date: today },
    update: {},
    create: {
      activeSubscriptions: 420,
      revenue: 12500.0,
      mrr: 9800.0,
      failedPayments: 3,
      churnRate: 1.2,
    },
  });

  // 5. Seed Release Metrics
  await prisma.releaseMetric.upsert({
    where: { buildId: 'build-v1.4.2' },
    update: {},
    create: {
      buildId: 'build-v1.4.2',
      deploymentStatus: 'PASSED',
      unitCoverage: 88.4,
      e2ePassRate: 99.1,
      failedBuilds: 0,
    },
  });

  console.log('✅ Baseline quality metrics seeded successfully.');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
