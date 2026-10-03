import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/smoke',
  timeout: 15_000,
  retries: 1,
  workers: 1,
  use: {
    trace: 'on-first-retry',
    extraHTTPHeaders: {
      'User-Agent': 'Matrix-Platform-Smoke-Canary/1.0',
    },
  },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'smoke-report' }]],
});
