import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const week = process.env.METRICS_WEEK!;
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
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
