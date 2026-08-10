import { describe, expect, it } from 'vitest';

import { cpuScore, memoryScore } from '../src/scoring.js';

describe('cpuScore', () => {
  it('returns 100 for low CPU usage', () => {
    expect(cpuScore(30)).toBe(100);
  });

  it('returns 75 for medium CPU usage', () => {
    expect(cpuScore(70)).toBe(75);
  });

  it('returns 40 for high CPU usage', () => {
    expect(cpuScore(90)).toBe(40);
  });
});

describe('memoryScore', () => {
  it('returns 100 for low memory usage', () => {
    expect(memoryScore(50)).toBe(100);
  });
});
