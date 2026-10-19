import { trace, SpanKind, SpanStatusCode } from '@opentelemetry/api';

const tracer = trace.getTracer('ai-gateway');

export interface LLMCallContext {
  provider: 'openai' | 'anthropic' | 'google' | string;
  model: string;
  temperature?: number;
  maxTokens?: number;
  costUsd?: number;
}

export interface LLMUsageResult {
  promptTokens?: number;
  completionTokens?: number;
  costUsd?: number;
  [key: string]: unknown;
}

export async function traceLLMCall<T extends LLMUsageResult>(
  ctx: LLMCallContext,
  execute: () => Promise<T>
): Promise<T> {
  const spanName = `gen_ai.client.${ctx.provider}`;

  return tracer.startActiveSpan(
    spanName,
    {
      kind: SpanKind.CLIENT, // Essential for Service Graph edges
    },
    async (span) => {
      span.setAttributes({
        'gen_ai.system': ctx.provider,
        'gen_ai.request.model': ctx.model,
        'gen_ai.request.temperature': ctx.temperature ?? 0.7,
        'peer.service': ctx.provider, // Label on Grafana Service Graph node
      });

      const startTime = Date.now();

      try {
        const result = await execute();
        const latencyMs = Date.now() - startTime;

        span.setAttributes({
          'gen_ai.usage.prompt_tokens': result.promptTokens ?? 0,
          'gen_ai.usage.completion_tokens': result.completionTokens ?? 0,
          'gen_ai.latency_ms': latencyMs,
          'finops.cost_usd': result.costUsd ?? ctx.costUsd ?? 0,
          'finops.provider': ctx.provider,
          'finops.model': ctx.model,
        });

        span.setStatus({ code: SpanStatusCode.OK });
        return result;
      } catch (error) {
        span.recordException(error as Error);
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: (error as Error).message,
        });
        throw error;
      } finally {
        span.end();
      }
    }
  );
}
