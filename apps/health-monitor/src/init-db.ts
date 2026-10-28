import { pool } from './database.js';

export async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS health_metrics (
      id SERIAL PRIMARY KEY,
      cpu_usage NUMERIC NOT NULL,
      memory_usage NUMERIC NOT NULL,
      health_score NUMERIC NOT NULL,
      recorded_at TIMESTAMP DEFAULT NOW()
    )
  `);
}
