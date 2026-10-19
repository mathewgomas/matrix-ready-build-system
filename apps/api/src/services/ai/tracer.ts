import { trace, SpanKind, SpanStatusCode } from '@opentelemetry/api';

const tracer = trace.getTracer('ai-gateway');

export interface LLMMetadata {
  provider: 'openai' | 'anthropic' | 'google' | string;
  model: string;
  temperature?: number;
  maxTokens?: number;
}

export interface LLMExecutionResult {
  promptTokens?: number;
  completionTokens?: number;
  costUsd?: number;
  [key: string]: unknown;
}

export async function traceLLMCall<T extends LLMExecutionResult>(
  meta: LLMMetadata,
  execute: () => Promise<T>
): Promise<T> {
  const spanName = `gen_ai.client.${meta.provider}`;

  return tracer.startActiveSpan(
    spanName,
    {
      kind: SpanKind.CLIENT, // Directs Grafana to draw outbound client dependency edge
    },
    async (span) => {
      span.setAttributes({
        'gen_ai.system': meta.provider,
        'gen_ai.request.model': meta.model,
        'gen_ai.request.temperature': meta.temperature ?? 0.7,
        'peer.service': meta.provider, // Defines the external node label in Service Graph
      });

      const startTime = Date.now();

      try {
        const result = await execute();
        const latencyMs = Date.now() - startTime;

        span.setAttributes({
          'gen_ai.usage.prompt_tokens': result.promptTokens ?? 0,
          'gen_ai.usage.completion_tokens': result.completionTokens ?? 0,
          'gen_ai.latency_ms': latencyMs,
          'finops.cost_usd': result.costUsd ?? 0,
          'finops.provider': meta.provider,
          'finops.model': meta.model,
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
