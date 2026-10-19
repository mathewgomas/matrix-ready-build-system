import { defineConfig, mergeConfig } from 'vitest/config';
import baseConfig from '../../vitest.base.js';

export default mergeConfig(
  baseConfig,
  defineConfig({
    test: {
      exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**', '**/*.spec.ts'],
    },
  })
);
