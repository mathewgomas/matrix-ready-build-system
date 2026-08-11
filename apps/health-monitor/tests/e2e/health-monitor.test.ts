import { describe, expect, it } from 'vitest';

describe('Health Monitor E2E', () => {
  it('creates and retrieves health data', async () => {
    // 1. Check /score (returns camelCase)
    const scoreResponse = await fetch('http://localhost:3001/score');

    expect(scoreResponse.status).toBe(200);

    const scoreBody = await scoreResponse.json();

    expect(scoreBody).toHaveProperty('healthScore');
    expect(typeof scoreBody.healthScore).toBe('number');
    expect(scoreBody.healthScore).toBeGreaterThanOrEqual(0);
    expect(scoreBody.healthScore).toBeLessThanOrEqual(100);

    // 2. Check /history/latest (returns snake_case)
    const latestResponse = await fetch('http://localhost:3001/history/latest');

    expect(latestResponse.status).toBe(200);

    const latestBody = await latestResponse.json();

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
