import type { CorsOptions } from 'cors';
import type { Request, Response, NextFunction } from 'express';

export function getAllowedOrigins(): Set<string> {
  return new Set(
    [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3001',
      process.env.FRONTEND_URL,
      ...(process.env.CORS_ORIGIN?.split(',').map((o) => o.trim()) ?? []),
    ].filter(Boolean) as string[]
  );
}

export function isAllowedOrigin(origin?: string): boolean {
  if (!origin) return true;
  return getAllowedOrigins().has(origin);
}

export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) {
      callback(null, true);
      return;
    }
    console.warn(`[SECURITY ALERT] Blocked CORS request from untrusted origin: ${origin}`);
    const err = new Error(`Origin ${origin} not allowed by CORS`) as Error & {
      status?: number;
    };
    err.status = 403;
    callback(err);
  },
  credentials: true,
};

export function corsErrorHandler(
  err: Error & { status?: number },
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  if (err.status === 403 || err.message?.includes('not allowed by CORS')) {
    res.status(403).json({
      success: false,
      error: 'Origin not allowed by CORS',
    });
    return;
  }
  next(err);
}
