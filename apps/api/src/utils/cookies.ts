import { Response } from 'express';
import { generateCsrfBundle, REFRESH_TOKEN_MAX_AGE_MS } from './csrf.js';

export function attachCsrfCookie(res: Response, userId: string): void {
  const isProd = process.env.NODE_ENV === 'production';
  const { cookieName, cookieValue } = generateCsrfBundle(userId);

  res.cookie(cookieName, cookieValue, {
    httpOnly: false, // Must be readable by Next.js client script
    secure: isProd, // Required for __Host- prefix
    sameSite: 'lax',
    path: '/', // Required for __Host- prefix (no domain attribute permitted)
    maxAge: REFRESH_TOKEN_MAX_AGE_MS,
  });
}
