import { describe, expect, it } from 'vitest';
import { collectSystemMetrics } from '../../../src/collector.js';

describe('collectSystemMetrics', () => {
  it('returns cpu and memory usage', async () => {
    const metrics = await collectSystemMetrics();

    expect(metrics).toHaveProperty('cpuUsage');
    expect(metrics).toHaveProperty('memoryUsage');

    expect(typeof metrics.cpuUsage).toBe('number');
    expect(typeof metrics.memoryUsage).toBe('number');
  });
});
