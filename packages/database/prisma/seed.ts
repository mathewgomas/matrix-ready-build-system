import { prisma } from '../src/index.js';
import bcrypt from 'bcryptjs';

async function main() {
  console.log('🌱 Starting database seed...');

  // 1. Seed Auth Users (Free & Pro Demo Accounts)
  const hashedPassword = await bcrypt.hash('123456', 10);

  const freeUser = await prisma.user.upsert({
    where: { email: 'free@demo.com' },
    update: { password: hashedPassword, plan: 'FREE' },
    create: {
      email: 'free@demo.com',
      password: hashedPassword,
      name: 'Free Demo User',
      plan: 'FREE',
      usage: 12,
    },
  });

  const proUser = await prisma.user.upsert({
    where: { email: 'pro@demo.com' },
    update: { password: hashedPassword, plan: 'PRO' },
    create: {
      email: 'pro@demo.com',
      password: hashedPassword,
      name: 'Pro Demo User',
      plan: 'PRO',
      usage: 450,
    },
  });

  console.log(`✅ Users seeded: ${freeUser.email} (FREE), ${proUser.email} (PRO)`);

  // 2. Clear old dashboard telemetry data
  await prisma.incident.deleteMany();
  await prisma.defect.deleteMany();
  await prisma.executiveSnapshot.deleteMany();
  await prisma.release.deleteMany();

  // 3. Seed Incidents (Active & Historical across SEV-1, SEV-2, SEV-3)
  await prisma.incident.createMany({
    data: [
      {
        id: 'inc-101',
        title: 'Elevated P99 latency on /api/v1/auth/token endpoint',
        severity: 'SEV-2',
        status: 'INVESTIGATING',
        service: 'API Gateway',
        impactedEndpoints: ['/api/v1/auth/token', '/api/v1/auth/refresh'],
        mttdMinutes: 3.5,
        mttaMinutes: 6.2,
        mttrMinutes: 0,
        commander: 'Alex Mercer (SRE)',
        createdAt: new Date(Date.now() - 45 * 60 * 1000), // 45 mins ago
      },
      {
        id: 'inc-102',
        title: 'Intermittent connection timeouts in PostgreSQL connection pool',
        severity: 'SEV-1',
        status: 'IDENTIFIED',
        service: 'Database Cluster',
        impactedEndpoints: ['/api/v1/telemetry', '/api/v1/metrics'],
        mttdMinutes: 2.1,
        mttaMinutes: 4.8,
        mttrMinutes: 0,
        commander: 'Sarah Connor (Staff Infra)',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hrs ago
      },
      {
        id: 'inc-103',
        title: 'Memory leak in Health Monitor worker process',
        severity: 'SEV-3',
        status: 'RESOLVED',
        service: 'Health Monitor',
        impactedEndpoints: ['/health/live'],
        mttdMinutes: 8.0,
        mttaMinutes: 12.5,
        mttrMinutes: 34.0,
        commander: 'Devon Vance',
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        resolvedAt: new Date(Date.now() - 23 * 60 * 60 * 1000),
      },
      {
        id: 'inc-104',
        title: 'Redis cluster cache invalidation failure during rolling release',
        severity: 'SEV-2',
        status: 'RESOLVED',
        service: 'Cache Layer',
        impactedEndpoints: ['/api/v1/projects'],
        mttdMinutes: 5.2,
        mttaMinutes: 7.0,
        mttrMinutes: 22.4,
        commander: 'Alex Mercer (SRE)',
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        resolvedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 + 30 * 60 * 1000),
      },
    ],
  });

  console.log('✅ Incidents seeded');

  // 4. Seed Defects
  await prisma.defect.createMany({
    data: [
      {
        id: 'def-201',
        title: 'JWT expiry calculation off by 3600 seconds on timezone change',
        type: 'SECURITY',
        priority: 'P0',
        status: 'IN_PROGRESS',
        escapedToProd: true,
        affectedVersion: 'v2.4.1',
        assignedTo: 'Security Team',
        reopenCount: 0,
        reportedAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
      },
      {
        id: 'def-202',
        title: 'Prisma Client connection leak on aborted HTTP requests',
        type: 'PERFORMANCE',
        priority: 'P1',
        status: 'OPEN',
        escapedToProd: true,
        affectedVersion: 'v2.4.0',
        assignedTo: 'Backend Core',
        reopenCount: 1,
        reportedAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
      },
      {
        id: 'def-203',
        title: 'Sparkline SVG rendering artifact on Safari mobile viewport',
        type: 'REGRESSION',
        priority: 'P2',
        status: 'RESOLVED',
        escapedToProd: false,
        affectedVersion: 'v2.4.0',
        assignedTo: 'Frontend Team',
        reopenCount: 0,
        reportedAt: new Date(Date.now() - 48 * 60 * 60 * 1000),
      },
      {
        id: 'def-204',
        title: 'Role-based route guard flash before redirection on /dashboard/executive',
        type: 'FUNCTIONAL',
        priority: 'P1',
        status: 'OPEN',
        escapedToProd: false,
        affectedVersion: 'v2.5.0-rc1',
        assignedTo: 'Frontend Team',
        reopenCount: 0,
        reportedAt: new Date(Date.now() - 6 * 60 * 60 * 1000),
      },
    ],
  });

  console.log('✅ Defects seeded');

  // 5. Seed Executive Snapshots (Historical EQI trend)
  const snapshots = [];
  for (let i = 14; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const eqiScore = Number((91 + Math.sin(i) * 3.5 + (14 - i) * 0.2).toFixed(1));
    snapshots.push({
      eqiScore,
      eqiGrade: eqiScore >= 92 ? 'EXCELLENT' : 'GOOD',
      availabilityScore: Number((99.92 + Math.random() * 0.07).toFixed(2)),
      performanceScore: Number((90 + Math.random() * 6).toFixed(1)),
      releaseSafetyScore: Number((94 + Math.random() * 4).toFixed(1)),
      remediationScore: Number((89 + Math.random() * 8).toFixed(1)),
      aiReliabilityScore: Number((95 + Math.random() * 4).toFixed(1)),
      targetSla: 99.9,
      currentAttainment: 99.96,
      totalBudgetMinutes: 43.2,
      budgetRemainingMinutes: Number((35 + Math.random() * 6).toFixed(1)),
      burnRateFactor: Number((0.7 + Math.random() * 0.4).toFixed(2)),
      burnState: 'NOMINAL',
      createdAt: date,
    });
  }

  await prisma.executiveSnapshot.createMany({ data: snapshots });
  console.log('✅ Executive snapshots seeded (15 days history)');

  // 6. Seed Releases
  await prisma.release.createMany({
    data: [
      {
        version: 'v2.4.2',
        status: 'DEPLOYED',
        rollbackCount: 0,
        successRate: 100.0,
        leadTimeHours: 1.2,
        deployedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        version: 'v2.4.1',
        status: 'DEPLOYED',
        rollbackCount: 1,
        successRate: 98.4,
        leadTimeHours: 2.5,
        deployedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      },
      {
        version: 'v2.4.0',
        status: 'DEPLOYED',
        rollbackCount: 0,
        successRate: 100.0,
        leadTimeHours: 1.8,
        deployedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
      },
    ],
  });

  console.log('✅ Releases seeded');
  console.log('✨ Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
