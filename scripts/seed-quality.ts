import dotenv from 'dotenv';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

// 1. Load environment configs FIRST before reading process.env
dotenv.config({ path: '.env' });
dotenv.config({ path: '.env.metrics' });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('❌ DATABASE_URL is missing in process.env');
  process.exit(1);
}

// 2. Properly instantiate pg Pool with SSL for Render
const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('DATABASE_URL =', process.env.DATABASE_URL ? 'FOUND' : 'MISSING');
  console.log('METRICS_WEEK =', process.env.METRICS_WEEK);

  const week = process.env.METRICS_WEEK?.trim();

  console.log('raw =', JSON.stringify(process.env.METRICS_WEEK));
  console.log('trimmed =', JSON.stringify(week));

  if (!week || !/^\d{4}-W\d{2}$/.test(week)) {
    throw new Error('METRICS_WEEK must be in the format YYYY-WNN (e.g. 2026-W32)');
  }

  const buildPass = process.env.METRICS_BUILD === 'PASS';
  const lintPass = process.env.METRICS_LINT === 'PASS';
  const e2ePass = process.env.METRICS_E2E === 'PASS';
  const coverage =
    process.env.METRICS_COVERAGE && process.env.METRICS_COVERAGE !== 'N/A'
      ? parseFloat(process.env.METRICS_COVERAGE)
      : null;
  const commits = process.env.METRICS_COMMITS ? parseInt(process.env.METRICS_COMMITS, 10) : null;
  const testStatus = process.env.METRICS_TEST ?? null;
  const buildStatus = process.env.METRICS_BUILD ?? null;

  await prisma.qualityMetric.upsert({
    where: { week },
    update: { buildPass, lintPass, e2ePass, coverage, commits, testStatus, buildStatus },
    create: { week, buildPass, lintPass, e2ePass, coverage, commits, testStatus, buildStatus },
  });

  console.log(`Metrics upserted for ${week}`);
}

main()
  .catch((error) => {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
