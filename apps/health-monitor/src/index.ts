import Fastify from 'fastify';
import cors from '@fastify/cors';
import { collectSystemMetrics } from './collector.js';
import { startScheduler, saveCurrentSnapshot } from './scheduler.js';

import { cpuScore, memoryScore, calculateHealthScore } from './scoring.js';

import { register, requestCounter, healthScoreGauge } from './metrics.js';

import { testDatabaseConnection, pool, saveHealthMetric, initDb } from './database.js';

const app = Fastify({
  logger: true,
});

app.addHook('onRequest', async () => {
  requestCounter.inc();
});

await app.register(cors);

app.get('/', async () => {
  return {
    service: 'health-monitor',
    version: '1.0.0',
  };
});

app.get('/health', async () => {
  return {
    status: 'UP',
    timestamp: new Date().toISOString(),
  };
});

app.get('/db-health', async () => {
  try {
    const result = await pool.query('SELECT NOW() AS current_time');

    return {
      status: 'UP',
      databaseTime: result.rows[0].current_time,
    };
  } catch (error) {
    return {
      status: 'DOWN',
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
});

app.get('/score', async () => {
  const { cpuUsage, memoryUsage } = await collectSystemMetrics();

  const score = calculateHealthScore(
    100, // Response score
    100, // Error score
    cpuScore(cpuUsage),
    memoryScore(memoryUsage),
    100 // DB score
  );

  healthScoreGauge.set(score);

  await saveHealthMetric(cpuUsage, memoryUsage, score);

  return {
    cpuUsage,
    memoryUsage,
    healthScore: Number(score.toFixed(2)),
    status:
      score >= 90
        ? 'Excellent'
        : score >= 75
          ? 'Good'
          : score >= 60
            ? 'Warning'
            : score >= 40
              ? 'Poor'
              : 'Critical',
  };
});

app.get('/metrics', async (_, reply) => {
  reply.type('text/plain');
  return register.metrics();
});

app.get('/history', async (request) => {
  const query = request.query as {
    limit?: string;
    offset?: string;
  };

  const limit = Math.min(Number(query.limit ?? 100), 1000);

  const offset = Number(query.offset ?? 0);

  const totalResult = await pool.query('SELECT COUNT(*) FROM health_metrics');

  const result = await pool.query(
    `
    SELECT *
    FROM health_metrics
    ORDER BY recorded_at DESC
    LIMIT $1
    OFFSET $2
    `,
    [limit, offset]
  );

  return {
    total: Number(totalResult.rows[0].count),
    limit,
    offset,
    count: result.rows.length,
    data: result.rows,
  };
});

app.get('/history/latest', async () => {
  const result = await pool.query(`
    SELECT *
    FROM health_metrics
    ORDER BY recorded_at DESC
    LIMIT 1
  `);

  return result.rows[0] ?? null;
});

app.get('/history/recent', async () => {
  const result = await pool.query(`
    SELECT
      recorded_at,
      health_score,
      cpu_usage,
      memory_usage
    FROM health_metrics
    ORDER BY recorded_at DESC
    LIMIT 50
  `);

  return result.rows;
});

export const start = async (port = Number(process.env.PORT ?? 3002)) => {
  try {
    await testDatabaseConnection();
    await initDb();
    await saveCurrentSnapshot();
    startScheduler();

    const address = await app.listen({
      host: '0.0.0.0',
      port,
    });

    console.log(`Health Monitor running on ${address}`);
    return address;
  } catch (error) {
    app.log.error(error);
    throw error;
  }
};

if (process.env.NODE_ENV !== 'test') {
  start().catch(() => process.exit(1));
}

export { app };
