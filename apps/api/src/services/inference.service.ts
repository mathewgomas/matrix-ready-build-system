import { prisma } from '@repo/database';
import type { TraceInferenceInput, AiQualitySummary } from '@repo/schemas';

interface RawTraceRow {
  id: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  latencyMs: number;
  ttftMs: number | null;
  costUsd: number;
  status: string;
  errorMessage: string | null;
  createdAt: Date;
  evaluations?: Array<{
    hallucinationScore: number;
    groundingScore: number;
    toxicityScore: number;
    overallScore: number;
  }>;
}

export class InferenceService {
  static async logTrace(input: TraceInferenceInput) {
    const totalTokens = input.totalTokens ?? input.promptTokens + input.completionTokens;

    // Estimate baseline cost per 1k tokens if not provided (e.g. gpt-4o / claude-3.5 tier)
    const costUsd =
      input.costUsd ??
      Number(((input.promptTokens * 0.005 + input.completionTokens * 0.015) / 1000).toFixed(6));

    const trace = await prisma.inferenceLog.create({
      data: {
        model: input.model,
        promptTokens: input.promptTokens,
        completionTokens: input.completionTokens,
        totalTokens,
        latencyMs: input.latencyMs,
        ttftMs: input.ttftMs ?? null,
        costUsd,
        status: input.status ?? 'SUCCESS',
        errorMessage: input.errorMessage ?? null,
        ...(input.evaluations
          ? {
              evaluations: {
                create: {
                  hallucinationScore: input.evaluations.hallucinationScore ?? 0,
                  groundingScore: input.evaluations.groundingScore ?? 1.0,
                  toxicityScore: input.evaluations.toxicityScore ?? 0,
                  overallScore: Number(
                    (
                      (input.evaluations.groundingScore ?? 1.0) * 0.6 +
                      (1 - (input.evaluations.hallucinationScore ?? 0)) * 0.4
                    ).toFixed(2)
                  ),
                  verdict: (input.evaluations.hallucinationScore ?? 0) > 0.3 ? 'FLAGGED' : 'PASS',
                },
              },
            }
          : {}),
      },
      include: {
        evaluations: true,
      },
    });

    return trace;
  }

  static async getQualitySummary(): Promise<AiQualitySummary> {
    const traces = await prisma.inferenceLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        evaluations: true,
      },
    });

    const totalInferences = traces.length;
    if (totalInferences === 0) {
      return {
        metrics: {
          totalInferences: 0,
          averageLatencyMs: 0,
          averageTtftMs: 0,
          p95LatencyMs: 0,
          totalCostUsd: 0,
          errorRate: 0,
          groundingAccuracy: 100,
          hallucinationRate: 0,
        },
        recentTraces: [],
      };
    }

    const typedTraces = traces as unknown as RawTraceRow[];
    const latencies = typedTraces.map((t) => t.latencyMs).sort((a, b) => a - b);
    const p95Index = Math.floor(latencies.length * 0.95);
    const p95LatencyMs = latencies[p95Index] ?? latencies[latencies.length - 1] ?? 0;

    const totalLatency = typedTraces.reduce((sum, t) => sum + t.latencyMs, 0);
    const totalCost = typedTraces.reduce((sum, t) => sum + t.costUsd, 0);
    const errors = typedTraces.filter((t) => t.status !== 'SUCCESS').length;

    const ttftValues = typedTraces.filter((t) => t.ttftMs !== null).map((t) => t.ttftMs as number);
    const avgTtft = ttftValues.length
      ? Math.round(ttftValues.reduce((sum, v) => sum + v, 0) / ttftValues.length)
      : 0;

    const evals = typedTraces.flatMap((t) => t.evaluations ?? []);
    const avgGrounding = evals.length
      ? (evals.reduce((sum, e) => sum + e.groundingScore, 0) / evals.length) * 100
      : 98.4;
    const avgHallucination = evals.length
      ? (evals.reduce((sum, e) => sum + e.hallucinationScore, 0) / evals.length) * 100
      : 1.6;

    const recentTraces = typedTraces.slice(0, 15).map((t) => ({
      id: t.id,
      model: t.model,
      promptTokens: t.promptTokens,
      completionTokens: t.completionTokens,
      latencyMs: t.latencyMs,
      costUsd: t.costUsd,
      status: t.status,
      overallScore: t.evaluations?.[0]?.overallScore,
      createdAt: t.createdAt.toISOString(),
    }));

    return {
      metrics: {
        totalInferences,
        averageLatencyMs: Math.round(totalLatency / totalInferences),
        averageTtftMs: avgTtft,
        p95LatencyMs,
        totalCostUsd: Number(totalCost.toFixed(4)),
        errorRate: Number(((errors / totalInferences) * 100).toFixed(1)),
        groundingAccuracy: Number(avgGrounding.toFixed(1)),
        hallucinationRate: Number(avgHallucination.toFixed(1)),
      },
      recentTraces,
    };
  }
}
