#!/usr/bin/env bash
set -euo pipefail

echo "Validating .env..."

[[ -f .env ]] || {
  echo "ERROR: .env not found"
  exit 1
}

# Check required variables
required_vars=(
  DATABASE_URL
  JWT_SECRET
)

for var in "${required_vars[@]}"; do
  if ! grep -q "^${var}=" .env; then
    echo "ERROR: Missing $var"
    exit 1
  fi
done

# Check for HTML encoding
if grep -q '&amp;' .env; then
  echo "ERROR: .env contains HTML encoding"
  exit 1
fi

# Load environment
set -a
# shellcheck disable=SC1091
source .env
set +a

[[ -n "${DATABASE_URL:-}" ]] || {
  echo "ERROR: DATABASE_URL missing"
  exit 1
}

[[ "$DATABASE_URL" == postgresql://* ]] || {
  echo "ERROR: DATABASE_URL is not PostgreSQL"
  exit 1
}

DB_HOST=$(echo "$DATABASE_URL" | sed -E 's#.*@([^:/?]+).*#\1#')
echo "✅ DATABASE_URL loaded"
if getent ahosts "$DB_HOST" >/dev/null; then
  echo "✅ DNS lookup successful"
else
  echo "ERROR: DNS lookup failed"
  exit 1
fi


if [[ "$DATABASE_URL" == *"amp;"* ]]; then
  echo "ERROR: DATABASE_URL contains HTML encoding"
  exit 1
fi

[[ "$DATABASE_URL" == *"sslmode=require"* ]] || {
  echo "ERROR: DATABASE_URL missing sslmode=require"
  exit 1
}

PSQL_URL="${DATABASE_URL/?schema=public/}"
if psql "$PSQL_URL" -c "SELECT 1;" >/dev/null 2>&1; then
  echo "✅ Database connection successful"
else
  echo "ERROR: Database connection failed"
  psql "$PSQL_URL" -c "SELECT 1;" || true
  exit 1
fi

echo "✅ .env validation passed"
