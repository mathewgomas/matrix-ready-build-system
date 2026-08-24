#!/usr/bin/env bash
set -Eeuo pipefail
mkdir -p logs

log() {
  echo "== $* =="
}

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

log "Fixing environment files"

bash scripts/fix-env.sh
# --------------------------------------------------
# Step 0: Sync .env
# --------------------------------------------------

log "Step 0: Sync .env"

bash scripts/sync-env.sh
bash scripts/fix-env.sh

# --------------------------------------------------
# Step 1: Fix .env
# --------------------------------------------------

log "Step 1: Validate .env"

bash scripts/validate-env.sh

if [[ -f .env ]]; then
  cp .env .env.bak

bash scripts/fix-env.sh
fi

# --------------------------------------------------
# Step 2: Load .env
# --------------------------------------------------

log "Step 2: Load .env"

set -a
# shellcheck disable=SC1091
source .env
set +a

DB_HOST=$(echo "$DATABASE_URL" | sed -E 's#.*@([^:/?]+).*#\1#')
DB_PORT=$(echo "$DATABASE_URL" | sed -nE 's#.*:([0-9]+)/.*#\1#p')

echo "✅ DATABASE_URL loaded"
echo "Database host: $DB_HOST"

echo "Checking for HTML-encoded values..."


if grep -qE '&(amp|lt|gt|quot|apos|#x?[0-9a-fA-F]+);|<|>|&quot;|&amp;' .env; then
  echo "❌ HTML encoded values detected:"
  grep -nE '&(amp|lt|gt|quot|apos|#x?[0-9a-fA-F]+);|<|>|&quot;|&amp;' .env
  exit 1
fi

echo "✅ No HTML encoding found"

[[ -n "${DATABASE_URL:-}" ]] || fail "DATABASE_URL missing"
[[ -n "${JWT_SECRET:-}" ]] || fail "JWT_SECRET missing"

log "Checking JWT_SECRET consistency"

# --------------------------------------------------
# Step 3: DNS check
# --------------------------------------------------

DB_HOST=$(echo "$DATABASE_URL" | sed -E 's#.*@([^:/?]+).*#\1#')
DB_PORT=$(echo "$DATABASE_URL" | sed -nE 's#.*:([0-9]+)/.*#\1#p')

DB_PORT=${DB_PORT:-5432}

log "Step 3: DNS check"

echo "DNS lookup with retries..."

DNS_OK=false

for i in {1..5}; do
  START=$(date +%s)

  if getent ahosts "$DB_HOST" >/dev/null; then
    END=$(date +%s)

    DNS_TIME=$((END-START))

echo "DNS lookup took ${DNS_TIME}s"

echo "$(date '+%F %T'),SUCCESS,${DNS_TIME}" >> logs/dns-timing.log

    echo "[DNS] succeeded on attempt $i"

    DNS_OK=true
    break
  fi

  echo "[DNS] attempt $i failed at $(date)"
  echo "$(date '+%F %T'),FAIL,$i" >> logs/dns-timing.log

  echo "[DNS] retrying in 5 seconds..."

  sleep 5
done

$DNS_OK || fail "DNS lookup failed after 5 attempts"

# --------------------------------------------------
# Step 4: PostgreSQL port check
# --------------------------------------------------

log "Step 4: Port 5432 check"

if nc -z "$DB_HOST" "$DB_PORT"; then
  echo "✅ Port reachable"
else
  fail "Port unreachable"
fi

# --------------------------------------------------
# Step 5: psql test
# --------------------------------------------------

log "Step 5: psql SELECT 1"

PSQL_URL=$(echo "$DATABASE_URL" \
  | sed 's/&connection_limit=[0-9]*//g' \
  | sed 's/&pool_timeout=[0-9]*//g')

echo "PSQL URL: $PSQL_URL"

if psql "$PSQL_URL" -c "SELECT 1;" >/dev/null; then
  echo "✅ psql connection successful"
else
  fail "psql connection failed"
fi

# --------------------------------------------------
# Step 6: Optional Prisma introspection
# --------------------------------------------------

log "Step 6: Prisma retry loop (db pull)"

if [[ "${RUN_DB_PULL:-false}" == "true" ]]; then
  success=false

  for i in {1..5}; do
    if pnpm prisma db pull; then
      success=true
      break
    fi

    echo "Introspection attempt $i failed, retrying in 10s..."
    sleep 10
  done

  $success || fail "Prisma introspection failed"
else
  echo "Skipped (set RUN_DB_PULL=true to introspect)"
fi

# --------------------------------------------------
# --------------------------------------------------
# Step 7: Prisma generate
# --------------------------------------------------
log "Step 7: Prisma generate"
EXISTING_CLIENT=$(find node_modules/.pnpm -maxdepth 1 -name '@prisma+client@*' -type d 2>/dev/null | head -1)
if [[ -n "$EXISTING_CLIENT" && -d "$EXISTING_CLIENT/node_modules/@prisma/client" && "${FORCE_GENERATE:-false}" != "true" ]]; then
  echo "✅ Using existing Prisma Client (set FORCE_GENERATE=true to regenerate)"
else
  pnpm exec prisma generate --schema=prisma/schema.prisma
fi

# --------------------------------------------------
# Step 8: Apply migrations
# --------------------------------------------------

RUN_MIGRATIONS=${RUN_MIGRATIONS:-false}

if [[ "$RUN_MIGRATIONS" == "true" ]] && pnpm run | grep -q "db:deploy"; then
  log "Step 8: db:deploy (apply pending migrations)"

  DEPLOY_OK=false

  for i in {1..5}; do
    echo "Migration attempt $i/5..."

    echo "Warming database connection..."
    psql "$PSQL_URL" -c "SELECT 1;" >/dev/null
    sleep 3

    if pnpm db:deploy; then
      DEPLOY_OK=true

      echo "[MIGRATE] succeeded on attempt $i"
      echo "$(date '+%F %T'),SUCCESS,$i" >> logs/prisma-success.log

      echo "✅ Migrations applied"
      break
    fi

    echo "[MIGRATE] attempt $i failed at $(date)"
    echo "$(date '+%F %T'),P1001,$i" >> logs/prisma-errors.log

    echo "[MIGRATE] retrying in 15 seconds..."
    sleep 15
  done

  if ! $DEPLOY_OK; then
    fail "Migrations failed to apply"
  fi
else
  echo "Skipping migrations (RUN_MIGRATIONS=false)"
fi

# --------------------------------------------------
# Step 8b: Seed Database Metrics
# --------------------------------------------------

SEED=${SEED:-false}

if [[ "$SEED" == "true" ]]; then
  log "Step 8b: Seeding quality metrics"

  SEED_OK=false

  for i in {1..3}; do
    echo "Seed attempt $i/3..."

    if node prisma/seed-metrics.js; then
      SEED_OK=true
      echo "[SEED] succeeded on attempt $i"
      echo "$(date '+%F %T'),SUCCESS,$i" >> logs/prisma-seed.log
      echo "✅ Database seeded successfully"
      break
    fi

    echo "[SEED] attempt $i failed at $(date)"
    echo "$(date '+%F %T'),FAILED,$i" >> logs/prisma-seed-errors.log
    echo "[SEED] retrying in 5 seconds..."
    sleep 5
  done

  if ! $SEED_OK; then
    fail "Seeding failed after 3 attempts"
  fi
else
  echo "Skipping seeding (set SEED=true to seed metrics)"
fi

# --------------------------------------------------
# Step 9: Start API + Web
# --------------------------------------------------

log "Step 9: Start API + Web"

fuser -k 3000/tcp 4000/tcp 2>/dev/null || true

pnpm dev &
DEV_PID=$!

# --------------------------------------------------
# Step 10: Wait for health endpoint
# --------------------------------------------------

log "Step 10: Waiting for API health"

HEALTH_OK=false

for i in {1..30}; do
  if curl -fsS http://localhost:4000/health >/dev/null 2>&1; then
    HEALTH_OK=true
    echo "✅ API healthy"
    echo "Health endpoint response:"

curl --max-time 5 -fsS http://localhost:4000/health

echo
    break
  fi

  echo "Waiting for health check ($i/30)..."
  sleep 2
done

$HEALTH_OK || fail "API never became healthy"

# --------------------------------------------------
# Step 11: Display URLs
# --------------------------------------------------

log "Services Ready"

echo "API: http://localhost:4000"
echo "Health: http://localhost:4000/health"
echo "Web: http://localhost:3000"

# Keep foreground attached
wait $DEV_PID
