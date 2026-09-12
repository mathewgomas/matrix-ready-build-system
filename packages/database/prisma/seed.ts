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

// Seed Billing & Multi-Tenancy
async function seedBilling() {
  await prisma.usageRecord.deleteMany({});
  await prisma.apiKey.deleteMany({});
  await prisma.invoice.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.organization.deleteMany({});

  const org = await prisma.organization.create({
    data: {
      name: 'Acme Quality Corp',
      slug: 'acme-corp',
      plan: 'PRO',
      spendingLimitUsd: 300.0,
      currentSpendUsd: 112.45,
    },
  });

  const projProd = await prisma.project.create({
    data: {
      orgId: org.id,
      name: 'Production LLM Gateway',
      slug: 'prod-llm-gateway',
      tokenBudget: 20000000,
      tokensUsed: 8450000,
    },
  });

  const projStaging = await prisma.project.create({
    data: {
      orgId: org.id,
      name: 'Staging Evaluation Pipeline',
      slug: 'staging-evals',
      tokenBudget: 5000000,
      tokensUsed: 1200000,
    },
  });

  // Daily Usage across last 14 days
  for (let d = 14; d >= 0; d--) {
    const usageDate = new Date(Date.now() - d * 24 * 60 * 60 * 1000);
    const tokensIn = Math.floor(Math.random() * 400000) + 150000;
    const tokensOut = Math.floor(Math.random() * 200000) + 80000;
    const costUsd = Number(((tokensIn * 0.003 + tokensOut * 0.012) / 1000).toFixed(4));
    const reqCount = Math.floor(Math.random() * 1200) + 400;

    await prisma.usageRecord.create({
      data: {
        projectId: projProd.id,
        date: usageDate,
        tokensIn,
        tokensOut,
        costUsd,
        reqCount,
      },
    });
  }

  // Seed Historical Invoices
  await prisma.invoice.createMany({
    data: [
      {
        orgId: org.id,
        invoiceNumber: 'INV-2026-08',
        amountUsd: 142.8,
        status: 'PAID',
        periodStart: new Date('2026-08-01'),
        periodEnd: new Date('2026-08-31'),
        paidAt: new Date('2026-08-31'),
      },
      {
        orgId: org.id,
        invoiceNumber: 'INV-2026-07',
        amountUsd: 128.5,
        status: 'PAID',
        periodStart: new Date('2026-07-01'),
        periodEnd: new Date('2026-07-31'),
        paidAt: new Date('2026-07-31'),
      },
      {
        orgId: org.id,
        invoiceNumber: 'INV-2026-06',
        amountUsd: 94.2,
        status: 'PAID',
        periodStart: new Date('2026-06-01'),
        periodEnd: new Date('2026-06-30'),
        paidAt: new Date('2026-06-30'),
      },
    ],
  });

  console.log('✓ Seeded Billing Organizations, Projects, Daily Usage & Invoices');
}

seedBilling().catch((e) => console.error(e));

// Seed Reliability & Incident Management
async function seedReliability() {
  await prisma.incidentEvent.deleteMany({});
  await prisma.incident.deleteMany({});
  await prisma.serviceLevelObjective.deleteMany({});
  await prisma.alertRule.deleteMany({});

  // 1. Seed Service Level Objectives
  await prisma.serviceLevelObjective.createMany({
    data: [
      {
        name: 'API Gateway Availability (99.9%)',
        service: 'api',
        metricTarget: 99.9,
        timeWindowDays: 30,
        currentSli: 99.95,
        errorBudgetRemaining: 74.2,
        burnRate: 0.9,
        status: 'HEALTHY',
      },
      {
        name: 'Inference Latency Target (< 350ms)',
        service: 'ai-gateway',
        metricTarget: 99.0,
        targetLatencyMs: 350,
        timeWindowDays: 30,
        currentSli: 98.4,
        errorBudgetRemaining: 42.0,
        burnRate: 1.8,
        status: 'WARNING',
      },
      {
        name: 'Evaluation Pipeline Ingestion (99.5%)',
        service: 'eval-worker',
        metricTarget: 99.5,
        timeWindowDays: 30,
        currentSli: 99.82,
        errorBudgetRemaining: 91.5,
        burnRate: 0.4,
        status: 'HEALTHY',
      },
    ],
  });

  // 2. Seed Incidents
  const activeInc = await prisma.incident.create({
    data: {
      incidentNumber: 'INC-1042',
      title: 'Elevated Token Latency on Upstream LLM Gateway',
      severity: 'SEV_2',
      status: 'IDENTIFIED',
      impactScope: 'AI Quality Inference Tracing (US-East)',
      commander: 'mathe@demo.com',
      summary: 'Upstream rate limits causing p95 latency spike to 620ms.',
      events: {
        create: [
          {
            message: 'Automated alert triggered: p95 latency exceeded 350ms threshold',
            type: 'STATUS_CHANGE',
            author: 'Alert Engine',
            timestamp: new Date(Date.now() - 45 * 60 * 1000),
          },
          {
            message: 'Identified token throttles on primary Claude model provider',
            type: 'ROOT_CAUSE',
            author: 'Incident Commander',
            timestamp: new Date(Date.now() - 20 * 60 * 1000),
          },
        ],
      },
    },
  });

  const resolvedInc = await prisma.incident.create({
    data: {
      incidentNumber: 'INC-1041',
      title: 'Transient 503 Spike in Chaos Controller Proxy',
      severity: 'SEV_3',
      status: 'RESOLVED',
      impactScope: 'Chaos Injection Testbed',
      commander: 'pro@demo.com',
      summary: 'Mock proxy circuit breaker tripped during high-load scenario test.',
      rootCause: 'Connection pool saturation under 50 RPS burst injection',
      startedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
      resolvedAt: new Date(Date.now() - 23 * 60 * 60 * 1000),
      events: {
        create: [
          {
            message: 'Incident resolved following connection pool limit increase to 200',
            type: 'MITIGATION',
            author: 'pro@demo.com',
            timestamp: new Date(Date.now() - 23 * 60 * 60 * 1000),
          },
        ],
      },
    },
  });

  // 3. Seed Alert Rules
  await prisma.alertRule.createMany({
    data: [
      {
        name: 'API 5xx Error Spike',
        metric: 'error_5xx_rate',
        condition: 'GREATER_THAN',
        threshold: 1.0,
        durationSec: 180,
        channel: 'SLACK',
        targetUrl: 'https://hooks.slack.com/services/qualityops/alerts',
        isEnabled: true,
      },
      {
        name: 'SLO Error Budget Rapid Burn',
        metric: 'burn_rate',
        condition: 'GREATER_THAN',
        threshold: 2.0,
        durationSec: 300,
        channel: 'PAGERDUTY',
        targetUrl: 'https://events.pagerduty.com/v2/enqueue',
        isEnabled: true,
      },
    ],
  });

  console.log(
    `✓ Seeded Reliability SLOs, Incidents (${activeInc.incidentNumber}, ${resolvedInc.incidentNumber}), and Alert Rules`
  );
}

seedReliability().catch((e) => console.error(e));

// Seed FinOps & Model Pricing Rates
async function seedFinOps() {
  await prisma.modelPricingRate.deleteMany({});
  await prisma.finOpsSnapshot.deleteMany({});

  await prisma.modelPricingRate.createMany({
    data: [
      {
        provider: 'openai',
        modelIdentifier: 'gpt-4o',
        inputPricePer1M: 5.0,
        outputPricePer1M: 15.0,
        latencyBaselineMs: 240.0,
        qualityScore: 94.2,
      },
      {
        provider: 'anthropic',
        modelIdentifier: 'claude-3-5-sonnet',
        inputPricePer1M: 3.0,
        outputPricePer1M: 15.0,
        latencyBaselineMs: 280.0,
        qualityScore: 95.8,
      },
      {
        provider: 'google',
        modelIdentifier: 'gemini-1.5-pro',
        inputPricePer1M: 3.5,
        outputPricePer1M: 10.5,
        latencyBaselineMs: 210.0,
        qualityScore: 92.4,
      },
    ],
  });

  await prisma.finOpsSnapshot.create({
    data: {
      totalCostUsd: 112.45,
      projectedMonthEndUsd: 285.5,
      grossMarginPct: 68.4,
      anomalyCount: 1,
      costPerInferenceAvg: 0.0034,
    },
  });

  console.log('✓ Seeded Model Pricing Rates & FinOps Baseline Snapshots');
}

seedFinOps().catch((e) => console.error(e));

// Seed AI Governance, Policies, Audits & Prompt Reviews
async function seedGovernance() {
  await prisma.complianceViolation.deleteMany({});
  await prisma.auditEvent.deleteMany({});
  await prisma.promptReview.deleteMany({});
  await prisma.dataClassification.deleteMany({});
  await prisma.governancePolicy.deleteMany({});

  const org = await prisma.organization.findFirst();

  if (!org) {
    console.log('No organization found, skipping audit events');
    return;
  }

  const orgId = org.id;

  // 1. Governance Policies
  const polPii = await prisma.governancePolicy.create({
    data: {
      name: 'Automated PII Masking & Redaction',
      category: 'PII',
      description:
        'Enforce real-time masking for SSN, National IDs, Credit Cards, and Email addresses',
      severity: 'CRITICAL',
      action: 'REDACT',
      isEnabled: true,
    },
  });

  const polModel = await prisma.governancePolicy.create({
    data: {
      name: 'Restricted Model Usage Guardrail',
      category: 'MODEL_RESTRICTION',
      description:
        'Prevent unapproved external LLM providers from processing customer payment payloads',
      severity: 'HIGH',
      action: 'BLOCK',
      isEnabled: true,
    },
  });

  await prisma.governancePolicy.create({
    data: {
      name: 'System Prompt Injection Shield',
      category: 'SAFETY',
      description:
        'Filter malicious prompt overrides and jailbreak signatures before upstream inference',
      severity: 'HIGH',
      action: 'BLOCK',
      isEnabled: true,
    },
  });

  // 2. Data Classifications
  await prisma.dataClassification.createMany({
    data: [
      {
        label: 'PUBLIC',
        color: '#10b981',
        description: 'Marketing copy and public documentation',
        allowedModels: 'gpt-4o,claude-3-5-sonnet,gemini-1.5-pro',
        enforceRedact: false,
      },
      {
        label: 'RESTRICTED',
        color: '#f43f5e',
        description: 'Financial transactions, customer PII, and API secrets',
        allowedModels: 'claude-3-5-sonnet',
        enforceRedact: true,
      },
    ],
  });

  // 3. Prompt Reviews
  await prisma.promptReview.createMany({
    data: [
      {
        promptPreview: 'User requested batch validation of billing SSN: 123-45-XXXX and CC numbers',
        modelRequested: 'gpt-4o',
        riskScore: 84.5,
        piiDetected: true,
        piiTypes: 'SSN, CREDIT_CARD',
        status: 'FLAGGED',
      },
      {
        promptPreview: 'Analyze system architecture logs for memory leak diagnosis in proxy worker',
        modelRequested: 'claude-3-5-sonnet',
        riskScore: 12.0,
        piiDetected: false,
        piiTypes: 'NONE',
        status: 'APPROVED',
        reviewerEmail: 'mathe@demo.com',
        reviewedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      },
    ],
  });

  // 4. Compliance Violations
  await prisma.complianceViolation.create({
    data: {
      policyId: polPii.id,
      actorEmail: 'free@demo.com',
      violationType: 'PII_LEAK_ATTEMPT',
      detail: 'Raw customer tax identification number detected in chat session context',
      severity: 'CRITICAL',
      mitigation: 'Prompt payload intercepted and masked by PII Redaction Proxy',
    },
  });

  await prisma.complianceViolation.create({
    data: {
      policyId: polModel.id,
      actorEmail: 'pro@demo.com',
      violationType: 'FORBIDDEN_MODEL_CALL',
      detail: 'Direct invocation of unapproved preview model in production pipeline',
      severity: 'HIGH',
      mitigation: 'Traffic redirected to certified Claude 3.5 Sonnet cluster',
    },
  });

  // 5. Audit Events
  if (org) {
    await prisma.auditEvent.createMany({
      data: [
        {
          orgId,
          actorEmail: 'mathe@demo.com',
          action: 'POLICY_OVERRIDE',
          resource: 'claude-3-5-sonnet',
          metadata: '{"reason": "Emergency incident triage", "incident": "INC-1042"}',
          ipAddress: '192.168.1.10',
        },
        {
          orgId,
          actorEmail: 'pro@demo.com',
          action: 'PII_REDACTED',
          resource: 'prompt-stream-gateway',
          metadata: '{"redactedFields": ["email", "credit_card"]}',
          ipAddress: '10.0.4.15',
        },
      ],
    });
  }

  console.log('✓ Seeded Governance Policies, Classifications, Prompt Reviews, and Audit Events');
}

seedGovernance().catch((e) => console.error(e));

// Seed Experimentation Platform (A/B Model Routing)
async function seedExperiments() {
  await prisma.experimentSample.deleteMany({});
  await prisma.experimentVariant.deleteMany({});
  await prisma.experiment.deleteMany({});

  const experiment = await prisma.experiment.create({
    data: {
      name: 'Production LLM Router Optimization (GPT-4o vs Claude 3.5 vs Gemini 1.5)',
      hypothesis:
        'Claude 3.5 Sonnet decreases hallucination while reducing latency compared to GPT-4o baseline.',
      targetMetric: 'Hallucination Rate & Cost-Per-Inference',
      status: 'RUNNING',
    },
  });

  const varA = await prisma.experimentVariant.create({
    data: {
      experimentId: experiment.id,
      name: 'Variant A (Baseline)',
      model: 'gpt-4o',
      trafficWeight: 50,
      config: { temperature: 0.2, topP: 0.95 },
    },
  });

  const varB = await prisma.experimentVariant.create({
    data: {
      experimentId: experiment.id,
      name: 'Variant B (Challenger 1)',
      model: 'claude-3-5-sonnet',
      trafficWeight: 25,
      config: { temperature: 0.2, topP: 0.9 },
    },
  });

  const varC = await prisma.experimentVariant.create({
    data: {
      experimentId: experiment.id,
      name: 'Variant C (Challenger 2)',
      model: 'gemini-1.5-pro',
      trafficWeight: 25,
      config: { temperature: 0.3, topP: 0.8 },
    },
  });

  const samples = [];
  // Generate 75 realistic telemetry samples per variant
  for (let i = 0; i < 75; i++) {
    samples.push({
      experimentId: experiment.id,
      variantId: varA.id,
      latencyMs: 310 + Math.random() * 40,
      tokenCost: 0.0052,
      hallucination: 0.035 + Math.random() * 0.015,
      winScore: 0.62 + Math.random() * 0.15,
    });
    samples.push({
      experimentId: experiment.id,
      variantId: varB.id,
      latencyMs: 185 + Math.random() * 25,
      tokenCost: 0.0031,
      hallucination: 0.008 + Math.random() * 0.006,
      winScore: 0.88 + Math.random() * 0.1,
    });
    samples.push({
      experimentId: experiment.id,
      variantId: varC.id,
      latencyMs: 240 + Math.random() * 35,
      tokenCost: 0.0028,
      hallucination: 0.022 + Math.random() * 0.01,
      winScore: 0.74 + Math.random() * 0.12,
    });
  }

  await prisma.experimentSample.createMany({ data: samples });
  console.log('✓ Seeded Experimentation Platform, Variants, and Multi-Model Samples');
}

seedExperiments().catch((e) => console.error(e));

async function runSeeds() {
  await main();
  await seedBilling();
  await seedReliability();
  await seedGovernance();
  await seedExperiments();
}

runSeeds()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
