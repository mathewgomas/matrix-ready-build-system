import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['apps/api/tests/setup.js'],

    include: ['apps/**/*.test.ts'],

    exclude: ['**/*.spec.ts', '**/node_modules/**', '**/dist/**', '**/playwright/**'],

    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{ts,js}'],
    },
  },
});
