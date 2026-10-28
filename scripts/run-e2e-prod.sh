#!/usr/bin/env bash
set -eo pipefail

echo "==> 1. Cleaning up active ports (4000, 3001, 3000)..."
fuser -k 4000/tcp 3001/tcp 3000/tcp 2>/dev/null || true

echo "==> 2. Setting production environment variables..."
export CSRF_SECRET="super-secure-production-csrf-secret-key-32chars"
export NODE_ENV=production

# Cleanup background server PIDs on exit
API_PID=""
WEB_PID=""
cleanup() {
  echo "==> Tearing down test servers..."
  [ -n "$API_PID" ] && kill "$API_PID" 2>/dev/null || true
  [ -n "$WEB_PID" ] && kill "$WEB_PID" 2>/dev/null || true
  fuser -k 4000/tcp 3001/tcp 3000/tcp 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "==> 3. Starting API backend..."
pnpm --filter api start &
API_PID=$!

echo "==> 4. Starting Next.js frontend on port 3001..."
pnpm --filter web exec next start -p 3001 &
WEB_PID=$!

echo "==> 5. Waiting for services to be ready..."
bash scripts/wait-for-api.sh

# Wait for Next.js to answer on port 3001
# shellcheck disable=SC2034
# shellcheck disable=SC2034
for i in {1..30}; do
  if curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3001/login | grep -E "200|307" >/dev/null; then
    echo "Web server ready on port 3001"
    break
  fi
  sleep 1
done

echo "==> 6. Executing Playwright E2E test matrix..."
pnpm playwright test --project=free --project=pro --project=admin

echo "==> All E2E tests completed successfully!"
