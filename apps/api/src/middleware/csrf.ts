import { Request, Response, NextFunction } from 'express';
import { verifySignedCsrfToken, getCsrfCookieName } from '../utils/csrf.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const ALLOWED_ORIGINS = new Set(
  ['http://localhost:3001', 'http://127.0.0.1:3001', process.env.FRONTEND_URL].filter(
    Boolean
  ) as string[]
);

export function requireCsrfAndOrigin(req: Request, res: Response, next: NextFunction): void {
  // 1. Skip safe HTTP methods (idempotent / read-only)
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  // 2. Origin & Referer Verification
  const originHeader = req.get('origin');
  const refererHeader = req.get('referer');
  const requestOrigin = originHeader || (refererHeader ? new URL(refererHeader).origin : null);

  if (!requestOrigin || !ALLOWED_ORIGINS.has(requestOrigin)) {
    console.warn('[SECURITY ALERT] Request blocked due to untrusted or missing origin', {
      origin: requestOrigin,
      method: req.method,
      path: req.originalUrl,
      ip: req.ip,
    });
    res.status(403).json({
      success: false,
      message: 'Forbidden: Invalid or untrusted request origin',
    });
    return;
  }

  // 3. Authorization Header Exemption (Direct API / Non-Browser / Service Auth)
  const authHeader = req.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return next();
  }

  // 4. Session Validation
  const userId = req.user?.id as string | undefined;
  if (!userId) {
    res.status(401).json({
      success: false,
      message: 'Unauthorized: Missing user authentication context',
    });
    return;
  }

  // 5. CSRF Cookie & Header Extraction
  const cookieName = getCsrfCookieName();
  const signedCookieValue = req.cookies?.[cookieName];
  const rawHeaderToken = req.get('x-csrf-token');

  if (!signedCookieValue || !rawHeaderToken) {
    console.warn('[SECURITY ALERT] Missing CSRF token or cookie', {
      userId,
      hasCookie: Boolean(signedCookieValue),
      hasHeader: Boolean(rawHeaderToken),
      method: req.method,
      path: req.originalUrl,
      ip: req.ip,
    });
    res.status(403).json({
      success: false,
      message: 'Forbidden: Missing CSRF credentials',
    });
    return;
  }

  // 6. Timing-Safe HMAC Cryptographic Verification
  const isValid = verifySignedCsrfToken(rawHeaderToken, signedCookieValue, userId);
  if (!isValid) {
    console.warn('[SECURITY ALERT] Invalid CSRF HMAC signature or token mismatch', {
      userId,
      method: req.method,
      path: req.originalUrl,
      ip: req.ip,
    });
    res.status(403).json({
      success: false,
      message: 'Forbidden: Invalid or forged CSRF token',
    });
    return;
  }

  return next();
}
