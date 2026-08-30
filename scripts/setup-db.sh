#!/usr/bin/env bash
set -euo pipefail

if [ -f .env ]; then
  set -a
  . ./.env
  set +a
fi

: "${DATABASE_URL:?DATABASE_URL is not set}"

echo "Checking database configuration..."

if ! echo "$DATABASE_URL" | grep -Eq '^postgres(ql)?://'; then
  echo "❌ Invalid DATABASE_URL"
  exit 1
fi

echo "✅ DATABASE_URL found"

PSQL_URL="${DATABASE_URL%%&connection_limit*}"

echo "Testing database connectivity..."

if psql "$PSQL_URL" -c "SELECT 1" >/dev/null 2>&1; then
  echo "✅ Database reachable"
else
  echo "❌ Cannot connect to database"
  exit 1
fi
