import { describe, expect, it } from 'vitest';
import { cpuScore, memoryScore } from '../../../src/scoring.js';

describe('cpuScore', () => {
  it('returns 100 for low CPU usage', () => {
    expect(cpuScore(20)).toBe(100);
  });

  it('returns a lower score for high CPU usage', () => {
    expect(cpuScore(90)).toBeLessThan(100);
  });
});

describe('memoryScore', () => {
  it('returns 100 for low memory usage', () => {
    expect(memoryScore(30)).toBe(100);
  });

  it('returns a lower score for high memory usage', () => {
    expect(memoryScore(90)).toBeLessThan(100);
  });
});
