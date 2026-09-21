import { test as setup } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const authFile = 'playwright/.auth/pro.json';

setup('authenticate as pro user', async ({ request }) => {
  const email = process.env.E2E_PRO_EMAIL || 'pro@demo.com';
  const password = process.env.E2E_PRO_PASSWORD || '123456';

  const res = await request.post(
    `${process.env.API_URL || process.env.INTERNAL_API_URL || 'http://127.0.0.1:4000'}/api/auth/login`,
    {
      data: { email, password },
    }
  );

  if (!res.ok()) {
    throw new Error(`Pro login failed: ${res.status()} ${await res.text()}`);
  }

  const data = await res.json();
  const dir = path.dirname(authFile);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const storageState = {
    cookies: [
      {
        name: 'auth_token',
        value: data.token,
        domain: 'localhost',
        path: '/',
        expires: -1,
        httpOnly: false,
        secure: false,
        sameSite: 'Lax' as const,
      },
    ],
    origins: [
      {
        origin: 'http://localhost:3001',
        localStorage: [
          { name: 'auth_token', value: data.token },
          { name: 'user', value: JSON.stringify(data.user) },
        ],
      },
      {
        origin: 'http://127.0.0.1:3001',
        localStorage: [
          { name: 'auth_token', value: data.token },
          { name: 'user', value: JSON.stringify(data.user) },
        ],
      },
    ],
  };

  fs.writeFileSync(authFile, JSON.stringify(storageState, null, 2));
});
