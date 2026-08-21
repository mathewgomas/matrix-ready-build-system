import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { app, start } from '../../src/index.js';

describe('Health Monitor E2E', () => {
  beforeAll(async () => {
    // Start server if not already listening
    try {
      await start(3001);
    } catch {
      // Ignore if already listening
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates and retrieves health data', async () => {
    // 1. Check /score (returns camelCase)
    const scoreResponse = await fetch('http://localhost:3001/score');

    expect(scoreResponse.status).toBe(200);

    const scoreBody = (await scoreResponse.json()) as { healthScore: number };

    expect(scoreBody).toHaveProperty('healthScore');
    expect(typeof scoreBody.healthScore).toBe('number');
    expect(scoreBody.healthScore).toBeGreaterThanOrEqual(0);
    expect(scoreBody.healthScore).toBeLessThanOrEqual(100);

    // 2. Check /history/latest (returns snake_case)
    const latestResponse = await fetch('http://localhost:3001/history/latest');

    expect(latestResponse.status).toBe(200);

    const latestBody = (await latestResponse.json()) as {
      cpu_usage: number;
      memory_usage: number;
      health_score: number;
    };

    expect(latestBody).toHaveProperty('cpu_usage');
    expect(latestBody).toHaveProperty('memory_usage');
    expect(latestBody).toHaveProperty('health_score');

    expect(latestBody.cpu_usage).toBeGreaterThanOrEqual(0);
    expect(latestBody.cpu_usage).toBeLessThanOrEqual(100);

    expect(latestBody.memory_usage).toBeGreaterThanOrEqual(0);
    expect(latestBody.memory_usage).toBeLessThanOrEqual(100);

    expect(latestBody.health_score).toBeGreaterThanOrEqual(0);
    expect(latestBody.health_score).toBeLessThanOrEqual(100);
  });
});
