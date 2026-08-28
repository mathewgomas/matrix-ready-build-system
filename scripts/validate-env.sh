#!/usr/bin/env bash
set -euo pipefail

bash scripts/fix-env.sh

set -e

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
	DUPLICATES=$(cut -d= -f1 .env | sort | uniq -d)

if [[ -n "$DUPLICATES" ]]; then
  echo "ERROR: Duplicate environment variables found"
  echo "$DUPLICATES"
  exit 1
fi

echo "✅ No duplicate keys"

if grep -qE '^[A-Z_]+=$' .env; then
  echo "ERROR: Empty environment variables found"
  grep -nE '^[A-Z_]+=$' .env
  exit 1
fi

echo "✅ No empty values"

if grep -qE '^[A-Z_]+\s+=' .env; then
  echo "ERROR: Invalid spacing around ="
  exit 1
fi

echo "✅ Formatting looks good"


  if ! grep -q "^${var}=" .env; then
    echo "ERROR: Missing $var"
    exit 1
  fi
done

# Check for actual HTML entities
echo "DEBUG:"
grep -nE '&(amp|lt|gt|quot|apos);' .env || true

if grep -qE '&(amp|lt|gt|quot|apos);' .env; then
  echo "ERROR: HTML encoding detected"
  grep -nE '&(amp|lt|gt|quot|apos);' .env
  exit 1
fi

# Load environment
set -a
# shellcheck disable=SC1091
source .env
[[ -n "${JWT_SECRET:-}" ]] || {
  echo "ERROR: JWT_SECRET missing"
  exit 1
}

echo "✅ JWT_SECRET loaded"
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

if [[ "$DATABASE_URL" != *"localhost"* ]] &&
   [[ "$DATABASE_URL" != *"127.0.0.1"* ]]; then
  [[ "$DATABASE_URL" == *"sslmode=require"* ]] || {
    echo "ERROR: DATABASE_URL missing sslmode=require"
    exit 1
  }
fi

PSQL_URL=$(echo "$DATABASE_URL" \
  | sed 's/&connection_limit=[0-9]*//g' \
  | sed 's/&pool_timeout=[0-9]*//g')

if pg_isready -d "$PSQL_URL" >/dev/null 2>&1; then
  echo "✅ Database is accepting connections"
else
  echo "⚠️ Database is not reachable"
fi

echo "✅ .env validation passed"
