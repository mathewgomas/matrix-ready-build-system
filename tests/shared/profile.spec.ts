import { test, expect } from '@playwright/test';
import { login } from '../helpers/login.js';

test.use({ storageState: { cookies: [], origins: [] } });

test('profile page loads after login', async ({ page }) => {
  await login(page, 'free@demo.com', '123456');

  // Navigate to profile
  await page.goto('/profile');
  await expect(page).toHaveURL(/profile/);
});
