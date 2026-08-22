import { mergeConfig } from 'vitest/config';
import baseConfig from '../../vitest.base.ts';

export default mergeConfig(baseConfig, {
  test: {
    setupFiles: ['../../test/setup.ts'],
  },
});
