import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { app, start } from '../../src/index.js';

const TEST_PORT = 3099;

describe('Health Monitor E2E', () => {
  beforeAll(async () => {
    await start(TEST_PORT);
  });

  afterAll(async () => {
    if (app && typeof app.close === 'function') {
      await app.close();
    }
  });

  it('creates and retrieves health data', async () => {
    // 1. Check /score
    const scoreResponse = await fetch(`http://localhost:${TEST_PORT}/score`);
    expect(scoreResponse.status).toBe(200);

    const scoreBody = (await scoreResponse.json()) as {
      healthScore: number;
    };

    expect(scoreBody).toHaveProperty('healthScore');
    expect(typeof scoreBody.healthScore).toBe('number');
    expect(scoreBody.healthScore).toBeGreaterThanOrEqual(0);
    expect(scoreBody.healthScore).toBeLessThanOrEqual(100);

    // 2. Check /history/latest
    const latestResponse = await fetch(`http://localhost:${TEST_PORT}/history/latest`);
    expect(latestResponse.status).toBe(200);

    const latestBody = (await latestResponse.json()) as Record<string, unknown>;
    expect(latestBody).toBeDefined();
  });
});
