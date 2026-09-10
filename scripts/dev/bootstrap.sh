#!/usr/bin/env bash
set -e

docker compose up -d

until nc -z localhost 5432; do
  echo "Waiting for PostgreSQL..."
  sleep 2
done

echo "PostgreSQL ready"

pnpm --filter @repo/database exec prisma migrate deploy \
  --config prisma.config.ts

pnpm db:seed

echo "Development environment ready"
