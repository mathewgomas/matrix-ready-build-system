import { describe, it, expect, afterEach } from 'vitest';
import jwt from 'jsonwebtoken';
import { AuthService } from '../../src/services/auth.service.js';

describe('JWT signing and secret hardening', () => {
  const originalSecret = process.env.JWT_SECRET;

  afterEach(() => {
    process.env.JWT_SECRET = originalSecret;
  });

  it('signs access tokens explicitly with HS256 and a 15-minute expiration', () => {
    process.env.JWT_SECRET = 'a'.repeat(48);

    const token = AuthService.generateAccessToken({
      id: 'user-1',
      email: 'pro@demo.com',
      role: 'PRO',
    });

    const decodedComplete = jwt.decode(token, { complete: true }) as {
      header: { alg: string };
      payload: { userId: string; role: string; exp: number; iat: number };
    };

    expect(decodedComplete.header.alg).toBe('HS256');
    expect(decodedComplete.payload.userId).toBe('user-1');
    expect(decodedComplete.payload.role).toBe('PRO');
    expect(decodedComplete.payload.exp - decodedComplete.payload.iat).toBe(15 * 60);
  });

  it('rejects JWT_SECRET values shorter than 32 bytes', () => {
    process.env.JWT_SECRET = 'short-secret-under-32-bytes';

    expect(() =>
      AuthService.generateAccessToken({
        id: 'user-1',
        email: 'pro@demo.com',
        role: 'PRO',
      })
    ).toThrow(/at least 32 bytes/i);
  });

  it('rejects tokens signed with a non-HS256 algorithm when verified with HS256 allowlist', () => {
    const secret = 'b'.repeat(48);
    const hs512Token = jwt.sign({ userId: 'user-1' }, secret, { algorithm: 'HS512' });

    expect(() => jwt.verify(hs512Token, secret, { algorithms: ['HS256'] })).toThrow(
      /invalid algorithm/i
    );
  });
});
