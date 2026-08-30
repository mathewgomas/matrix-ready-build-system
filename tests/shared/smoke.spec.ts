import { test, expect, request as playwrightRequest } from '@playwright/test';

// Use an isolated context without preloaded storage state / cookies
test('API is reachable', async () => {
  const context = await playwrightRequest.newContext();
  const res = await context.post('http://localhost:4000/api/auth/login', {
    data: { email: 'nonexistent@mail.com', password: 'wrong' },
    timeout: 10000,
  });

  expect(res.status()).toBeLessThan(500);
  await context.dispose();
});
