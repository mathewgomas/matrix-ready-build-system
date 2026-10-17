#!/usr/bin/env bash
set -e

if ! pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
  echo "Starting PostgreSQL..."
  sudo service postgresql start
fi

until pg_isready -h localhost -p 5432 >/dev/null 2>&1; do
  sleep 1
done

psql "postgresql://health:health@localhost:5432/health_monitor" <<'SQL'
CREATE TABLE IF NOT EXISTS health_metrics (
    id SERIAL PRIMARY KEY,
    cpu_usage NUMERIC NOT NULL,
    memory_usage NUMERIC NOT NULL,
    health_score NUMERIC NOT NULL,
    recorded_at TIMESTAMP DEFAULT NOW()
);
SQL

echo "✅ PostgreSQL ready"
echo "✅ health_metrics table ready"
