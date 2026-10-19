import { trace, context, SpanStatusCode, type Span, type Tracer } from '@opentelemetry/api';

export const TRACER_NAME = 'matrix-tracer';

export function getTracer(name = TRACER_NAME): Tracer {
  return trace.getTracer(name);
}

/**
 * Wraps an async operation inside an OpenTelemetry span with automatic error capturing.
 */
export async function withSpan<T>(
  spanName: string,
  fn: (span: Span) => Promise<T>,
  attributes?: Record<string, string | number | boolean>
): Promise<T> {
  const tracer = getTracer();
  return tracer.startActiveSpan(spanName, async (span) => {
    if (attributes) {
      span.setAttributes(attributes);
    }
    try {
      const result = await fn(span);
      span.setStatus({ code: SpanStatusCode.OK });
      return result;
    } catch (err: any) {
      span.recordException(err);
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: err?.message || 'Unknown error occurred',
      });
      throw err;
    } finally {
      span.end();
    }
  });
}
