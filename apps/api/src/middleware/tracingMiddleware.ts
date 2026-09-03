import { Request, Response, NextFunction } from 'express';
import { trace, context } from '@opentelemetry/api';
import { randomUUID } from 'crypto';

export interface TraceableRequest extends Request {
  requestId?: string;
  traceId?: string;
  spanId?: string;
}

export function tracingMiddleware(req: TraceableRequest, res: Response, next: NextFunction): void {
  const requestId = (req.headers['x-request-id'] as string) || randomUUID();
  res.setHeader('x-request-id', requestId);

  const activeSpan = trace.getSpan(context.active());
  if (activeSpan) {
    const spanContext = activeSpan.spanContext();
    const traceId = spanContext.traceId;
    const spanId = spanContext.spanId;

    activeSpan.setAttribute('http.request_id', requestId);
    if (req.path) {
      activeSpan.setAttribute('http.route', req.path);
    }

    res.setHeader('x-trace-id', traceId);
    req.traceId = traceId;
    req.spanId = spanId;
  }

  req.requestId = requestId;
  next();
}
