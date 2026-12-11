import { describe, it, expect, afterEach } from 'vitest';
import express from 'express';
import cors from 'cors';
import request from 'supertest';
import { isAllowedOrigin, corsOptions, corsErrorHandler } from '../../src/config/cors.js';

describe('CORS origin allowlist', () => {
  const originalFrontendUrl = process.env.FRONTEND_URL;
  const originalCorsOrigin = process.env.CORS_ORIGIN;

  afterEach(() => {
    process.env.FRONTEND_URL = originalFrontendUrl;
    process.env.CORS_ORIGIN = originalCorsOrigin;
  });

  it('allows configured local and environment origins', () => {
    process.env.FRONTEND_URL = 'https://matrix-frontend-w9l6.onrender.com';
    process.env.CORS_ORIGIN = 'https://staging.example.com, https://admin.example.com';

    expect(isAllowedOrigin('http://localhost:3001')).toBe(true);
    expect(isAllowedOrigin('https://matrix-frontend-w9l6.onrender.com')).toBe(true);
    expect(isAllowedOrigin('https://admin.example.com')).toBe(true);
    expect(isAllowedOrigin(undefined)).toBe(true);
  });

  it('rejects untrusted origins in isAllowedOrigin', () => {
    expect(isAllowedOrigin('https://evil-attacker.example.com')).toBe(false);
  });

  it('sets Access-Control-Allow-Origin and credentials for allowlisted origins on Express', async () => {
    process.env.FRONTEND_URL = 'https://matrix-frontend-w9l6.onrender.com';

    const app = express();
    app.use(cors(corsOptions));
    app.get('/health', (_req, res) => res.json({ ok: true }));
    app.use(corsErrorHandler);

    const res = await request(app)
      .get('/health')
      .set('Origin', 'https://matrix-frontend-w9l6.onrender.com');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(
      'https://matrix-frontend-w9l6.onrender.com'
    );
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('blocks untrusted origins with 403 and omits Access-Control-Allow-Origin', async () => {
    const app = express();
    app.use(cors(corsOptions));
    app.get('/health', (_req, res) => res.json({ ok: true }));
    app.use(corsErrorHandler);

    const res = await request(app)
      .get('/health')
      .set('Origin', 'https://evil-attacker.example.com');

    expect(res.status).toBe(403);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.body.error).toBe('Origin not allowed by CORS');
  });
});
