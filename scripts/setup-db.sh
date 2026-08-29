#!/usr/bin/env bash
set -euo pipefail

ENVIRONMENT="${ENVIRONMENT:-development}"
ENV_FILE=".env.${ENVIRONMENT}"

if [ -f "$ENV_FILE" ]; then
  ENV_PATH="$ENV_FILE"
elif [ -f ".env" ]; then
  ENV_PATH=".env"
else
  ENV_PATH=""
fi

if [ -z "$ENV_PATH" ]; then
  echo "❌ No environment file found"
  echo
  echo "Checked:"
  echo "  $ENV_FILE"
  echo "  .env"
  echo
  echo "Create one containing:"
  echo 'DATABASE_URL="postgresql://postgres:postgres@localhost:5432/matrix_dev"'
  exit 1
fi

if [ -n "$ENV_PATH" ]; then
  set -a

  # shellcheck disable=SC1090
  # ENV_PATH is selected dynamically (.env, .env.development, .env.test, etc.).
  . "$ENV_PATH"

  set +a
fi

echo "Using environment file: $ENV_PATH"

if [ -f .env ]; then
  set -a
  . ./.env
  set +a
fi

: "${DATABASE_URL:?DATABASE_URL is not set}"

DB_NAME="${DB_NAME:-${DATABASE_URL##*/}}"
DB_NAME="${DB_NAME%%\?*}"

echo "Checking PostgreSQL..."

if ! pg_isready >/dev/null 2>&1; then
  echo "❌ PostgreSQL is not running"
  exit 1
fi

echo "Checking database $DB_NAME..."

if sudo -u postgres psql -tAc \
  "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" |
  grep -q 1; then

  echo "✅ Database exists"

else

  echo "Creating database..."

  sudo -u postgres createdb "$DB_NAME"

  echo "✅ Database created"

fi
