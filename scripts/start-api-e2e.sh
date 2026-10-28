#!/usr/bin/env bash
set -e

fuser -k 4000/tcp 2>/dev/null || true

export E2E=true
export NODE_ENV=development
export DATABASE_URL="postgresql://myapp_user:password123@127.0.0.1:5432/myapp?schema=public&sslmode=disable"

pnpm --filter api dev >/tmp/api-e2e.log 2>&1 &
