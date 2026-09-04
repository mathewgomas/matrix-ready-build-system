import { prisma } from '../src/index.js';

async function main() {
  const rateCards = [
    {
      provider: 'openai',
      model: 'gpt-4o',
      inputCostPer1k: 0.005,
      outputCostPer1k: 0.015,
      effectiveFrom: new Date('2026-01-01'),
    },
    {
      provider: 'anthropic',
      model: 'claude-3-5-sonnet',
      inputCostPer1k: 0.003,
      outputCostPer1k: 0.015,
      effectiveFrom: new Date('2026-01-01'),
    },
    {
      provider: 'google',
      model: 'gemini-1.5-pro',
      inputCostPer1k: 0.00125,
      outputCostPer1k: 0.005,
      effectiveFrom: new Date('2026-01-01'),
    },
  ];

  for (const card of rateCards) {
    await prisma.modelRateCard.upsert({
      where: { model: card.model },
      update: card,
      create: card,
    });
  }

  console.log('✅ Baseline model rate cards successfully seeded');
}

main()
  .catch((e) => {
    console.error('Error seeding rate cards:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
