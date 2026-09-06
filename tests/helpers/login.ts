import { Page } from '@playwright/test';

export async function login(page: Page, username: string, password: string) {
  // 1. Authenticate directly via backend API
  const response = await page.request.post('http://127.0.0.1:3001/api/auth/login', {
    data: {
      email: username.trim(),
      password,
    },
  });

  if (!response.ok()) {
    throw new Error(`Login API failed (${response.status()}): ${await response.text()}`);
  }

  const data = await response.json();

  // 2. Establish origin on /login (already lightweight and fast)
  await page.goto('/login', { waitUntil: 'commit', timeout: 30000 });

  // 3. Set cookie for SSR & middleware
  await page.context().addCookies([
    {
      name: 'auth_token',
      value: data.token,
      domain: 'localhost',
      path: '/',
      httpOnly: false,
      sameSite: 'Lax',
    },
  ]);

  // 4. Set localStorage for client components
  await page.evaluate((authData) => {
    localStorage.setItem('auth_token', authData.token);
    localStorage.setItem('user', JSON.stringify(authData.user));
  }, data);
}
