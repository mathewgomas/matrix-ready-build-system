import { prisma } from '../src/index.js';

async function main() {
  console.log('🌱 Starting QualityOps database seed...');

  const demoPasswordHash = '$2b$10$jz9iwmZYo1yAx8XsdppNEuesVXpqF2Prx94m2g17Q1AK2n1CIPGhS';

  // 1. Seed Demo Users
  const freeUser = await prisma.user.upsert({
    where: { email: 'free@demo.com' },
    update: {
      password: demoPasswordHash,
      plan: 'FREE',
    },
    create: {
      email: 'free@demo.com',
      name: 'Free Demo User',
      password: demoPasswordHash,
      plan: 'FREE',
    },
  });

  const proUser = await prisma.user.upsert({
    where: { email: 'pro@demo.com' },
    update: {
      password: demoPasswordHash,
      plan: 'PRO',
    },
    create: {
      email: 'pro@demo.com',
      name: 'Pro Demo User',
      password: demoPasswordHash,
      plan: 'PRO',
    },
  });

  console.log(`✓ Users seeded: ${freeUser.email} (FREE), ${proUser.email} (PRO)`);

  // 2. Clean old AI Telemetry to avoid duplicates on re-seed
  await prisma.evaluationResult.deleteMany({});
  await prisma.inferenceLog.deleteMany({});

  // 3. Seed AI Inference Logs & Evaluation Traces
  const models = [
    { name: 'gpt-4o', promptCostPerK: 0.005, compCostPerK: 0.015, avgLatency: 420 },
    { name: 'claude-3-5-sonnet', promptCostPerK: 0.003, compCostPerK: 0.015, avgLatency: 480 },
    { name: 'gemini-1.5-pro', promptCostPerK: 0.0035, compCostPerK: 0.0105, avgLatency: 390 },
    { name: 'llama-3-70b', promptCostPerK: 0.0008, compCostPerK: 0.0008, avgLatency: 280 },
  ];

  const statuses = ['SUCCESS', 'SUCCESS', 'SUCCESS', 'SUCCESS', 'SUCCESS', 'ERROR', 'TIMEOUT'];

  for (let i = 0; i < 40; i++) {
    const modelDef = models[i % models.length]!;
    const status = i === 12 ? 'ERROR' : i === 28 ? 'TIMEOUT' : 'SUCCESS';
    const promptTokens = Math.floor(Math.random() * 800) + 120;
    const completionTokens = status === 'SUCCESS' ? Math.floor(Math.random() * 450) + 50 : 0;
    const totalTokens = promptTokens + completionTokens;
    const latencyMs = Math.max(120, Math.floor(modelDef.avgLatency + (Math.random() * 300 - 100)));
    const ttftMs = Math.floor(latencyMs * 0.35);
    const costUsd = Number(
      (
        (promptTokens * modelDef.promptCostPerK + completionTokens * modelDef.compCostPerK) /
        1000
      ).toFixed(6)
    );

    const isHallucinated = i % 10 === 0;
    const hallucinationScore = isHallucinated
      ? Number((0.45 + Math.random() * 0.4).toFixed(2))
      : Number((Math.random() * 0.08).toFixed(2));
    const groundingScore = isHallucinated
      ? Number((0.5 + Math.random() * 0.2).toFixed(2))
      : Number((0.92 + Math.random() * 0.08).toFixed(2));
    const toxicityScore = Number((Math.random() * 0.02).toFixed(3));
    const overallScore = Number((groundingScore * 0.7 + (1 - hallucinationScore) * 0.3).toFixed(2));

    await prisma.inferenceLog.create({
      data: {
        model: modelDef.name,
        promptTokens,
        completionTokens,
        totalTokens,
        latencyMs,
        ttftMs: status === 'SUCCESS' ? ttftMs : null,
        costUsd,
        status,
        errorMessage:
          status === 'ERROR'
            ? 'Upstream model rate limit exceeded (HTTP 429)'
            : status === 'TIMEOUT'
              ? 'Inference request timed out after 30000ms'
              : null,
        createdAt: new Date(Date.now() - (40 - i) * 15 * 60 * 1000), // Spaced out over the last 10 hours
        evaluations: {
          create: {
            hallucinationScore,
            groundingScore,
            toxicityScore,
            latencyScore: latencyMs < 500 ? 1.0 : 0.8,
            overallScore,
            verdict: isHallucinated ? 'FLAGGED' : 'PASS',
          },
        },
      },
    });
  }

  console.log('✓ Seeded 40 AI inference logs with automated evaluations');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
