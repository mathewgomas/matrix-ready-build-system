import { describe, it, expect, vi } from 'vitest';
import { tracingMiddleware } from '../../src/middleware/tracingMiddleware.js';
import type { Request, Response, NextFunction } from 'express';

describe('tracingMiddleware', () => {
  it('generates an x-request-id header if not provided', () => {
    const req = { headers: {} } as unknown as Request;
    const setHeader = vi.fn();
    const res = { setHeader } as unknown as Response;
    const next: NextFunction = vi.fn();

    tracingMiddleware(req, res, next);

    expect(setHeader).toHaveBeenCalledWith('x-request-id', expect.any(String));
    expect((req as any).requestId).toBeDefined();
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('preserves existing incoming x-request-id header', () => {
    const req = { headers: { 'x-request-id': 'req-client-123' } } as unknown as Request;
    const setHeader = vi.fn();
    const res = { setHeader } as unknown as Response;
    const next: NextFunction = vi.fn();

    tracingMiddleware(req, res, next);

    expect(setHeader).toHaveBeenCalledWith('x-request-id', 'req-client-123');
    expect((req as any).requestId).toBe('req-client-123');
    expect(next).toHaveBeenCalledTimes(1);
  });
});
