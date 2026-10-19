import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function testDatabaseConnection(): Promise<void> {
  try {
    const result = await pool.query('SELECT NOW() AS current_time');

    console.log('✅ PostgreSQL connected:', result.rows[0].current_time);
  } catch (error) {
    console.error('❌ PostgreSQL connection failed');

    console.error(error);

    process.exit(1);
  }
}

export async function initDb(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS health_metrics (
      id SERIAL PRIMARY KEY,
      cpu_usage DOUBLE PRECISION NOT NULL,
      memory_usage DOUBLE PRECISION NOT NULL,
      health_score DOUBLE PRECISION NOT NULL,
      recorded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_health_metrics_recorded_at 
      ON health_metrics (recorded_at DESC);
  `);
}

export async function saveHealthMetric(
  cpuUsage: number,
  memoryUsage: number,
  healthScore: number
): Promise<void> {
  await pool.query(
    `
    INSERT INTO health_metrics (
      cpu_usage,
      memory_usage,
      health_score
    )
    VALUES ($1, $2, $3)
    `,
    [cpuUsage, memoryUsage, healthScore]
  );
}
