import crypto from 'crypto';
import { Response } from 'express';

const CSRF_SECRET =
  process.env.CSRF_SECRET ||
  (process.env.NODE_ENV !== 'production'
    ? 'c67f8e3d09a244199cba45f8e6c4e09f7a112233445566778899aabbccddeeff'
    : undefined);

if (!CSRF_SECRET || CSRF_SECRET.length < 32) {
  throw new Error(
    'FATAL: CSRF_SECRET environment variable must be set to at least 32 characters in production.'
  );
}

export const REFRESH_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function getCsrfCookieName(): string {
  return process.env.NODE_ENV === 'production' ? '__Host-csrf_token' : 'csrf_token';
}

export function generateCsrfBundle(userId: string) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hmac = crypto
    .createHmac('sha256', CSRF_SECRET!)
    .update(`${rawToken}:${userId}`)
    .digest('hex');

  return {
    rawToken,
    cookieValue: `${rawToken}.${hmac}`,
    cookieName: getCsrfCookieName(),
  };
}

export function attachCsrfCookie(res: Response, userId: string): string {
  const isProd = process.env.NODE_ENV === 'production';
  const { cookieName, cookieValue, rawToken } = generateCsrfBundle(userId);

  res.cookie(cookieName, cookieValue, {
    httpOnly: false, // Frontend client reads this cookie to set X-CSRF-Token
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: REFRESH_TOKEN_MAX_AGE_MS,
  });

  return rawToken;
}

export function verifySignedCsrfToken(
  rawHeaderToken: string | undefined,
  signedCookieValue: string | undefined,
  userId: string
): boolean {
  if (!rawHeaderToken || !signedCookieValue) return false;

  const parts = signedCookieValue.split('.');
  if (parts.length !== 2) return false;

  const [cookieRawToken, receivedHmac] = parts;

  // 1. Timing-safe match on raw token string
  const headerBuf = Buffer.from(rawHeaderToken, 'utf8');
  const cookieRawBuf = Buffer.from(cookieRawToken, 'utf8');
  if (headerBuf.length !== cookieRawBuf.length) return false;
  if (!crypto.timingSafeEqual(headerBuf, cookieRawBuf)) return false;

  // 2. Recompute and verify HMAC signature bound to userId
  const expectedHmac = crypto
    .createHmac('sha256', CSRF_SECRET!)
    .update(`${cookieRawToken}:${userId}`)
    .digest('hex');

  const receivedHmacBuf = Buffer.from(receivedHmac, 'utf8');
  const expectedHmacBuf = Buffer.from(expectedHmac, 'utf8');
  if (receivedHmacBuf.length !== expectedHmacBuf.length) return false;

  return crypto.timingSafeEqual(receivedHmacBuf, expectedHmacBuf);
}
