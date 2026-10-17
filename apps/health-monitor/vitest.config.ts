import { mergeConfig } from 'vitest/config';
import baseConfig from '../../vitest.base';

export default mergeConfig(baseConfig, {
  test: {
    setupFiles: ['../../test/setup.ts'],
    globalSetup: ['./test/global-setup.ts'],
    testTimeout: 30000,
  },
});
