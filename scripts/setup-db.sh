#!/usr/bin/env bash
set -euo pipefail

DB_NAME="qualityops"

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
