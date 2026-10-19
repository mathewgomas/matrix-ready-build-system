import { Request, Response, NextFunction } from 'express';
import { trace, context } from '@repo/observability';
import { randomUUID } from 'crypto';

export interface TraceableRequest extends Request {
  requestId?: string;
  traceId?: string;
  spanId?: string;
  user?: {
    id?: string;
    tenantId?: string;
    orgId?: string;
    plan?: string;
  };
}

export function tracingMiddleware(req: TraceableRequest, res: Response, next: NextFunction): void {
  const requestId = (req.headers['x-request-id'] as string) || randomUUID();
  res.setHeader('x-request-id', requestId);

  const activeSpan = trace.getSpan(context.active());
  if (activeSpan) {
    const spanContext = activeSpan.spanContext();
    const traceId = spanContext.traceId;
    const spanId = spanContext.spanId;

    const tenantId =
      (req.headers['x-tenant-id'] as string) ||
      req.user?.tenantId ||
      req.user?.orgId ||
      'anonymous';
    const userId = (req.headers['x-user-id'] as string) || req.user?.id || 'anonymous';
    const plan = (req.headers['x-user-plan'] as string) || req.user?.plan || 'free';

    activeSpan.setAttributes({
      'http.request_id': requestId,
      'http.route': req.path,
      'tenant.id': tenantId,
      'user.id': userId,
      'user.plan': plan,
    });

    res.setHeader('x-trace-id', traceId);
    req.traceId = traceId;
    req.spanId = spanId;
  }

  req.requestId = requestId;
  next();
}
