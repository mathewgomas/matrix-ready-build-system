#!/usr/bin/env bash

set -Eeuo pipefail

LOG_FILE="${LOG_FILE:-dev-reset.log}"
VERBOSE=false

if [[ "${1:-}" == "-v" ]]; then
  VERBOSE=true
fi

log() {
  echo "$@" | tee -a "$LOG_FILE"
}

step() {
  log ""
  log "================================"
  log "$1"
  log "================================"
}

fail() {
  log ""
  log "❌ FAILED: $1"
  exit 1
}

run() {
  local cmd="$1"

  if $VERBOSE; then
    log "▶ $cmd"
  fi

  eval "$cmd" 2>&1 | tee -a "$LOG_FILE"
}

retry() {
  local retries=${1:-3}
  local delay=${2:-5}
  shift 2

  local attempt=1

  while true; do
    if "$@"; then
      return 0
    fi

    if [[ $attempt -ge $retries ]]; then
      return 1
    fi

    log "⚠️ Retry $attempt/$retries failed. Waiting ${delay}s..."
    sleep "$delay"

    attempt=$((attempt + 1))
  done
}

trap 'log ""; log "❌ Error near line $LINENO"; exit 1' ERR

cleanup() {
  if [[ -n "${API_PID:-}" ]]; then
    log "Stopping API process $API_PID"

    kill "$API_PID" 2>/dev/null || true
  fi
}

: > "$LOG_FILE"

step "Step 1: Validate .env"

[[ -f .env ]] || fail ".env file not found"

sed -i 's/&amp;/\&/g' .env

grep DATABASE_URL .env | tee -a "$LOG_FILE" \
  || fail "DATABASE_URL missing"

step "Step 2: Load environment"

set -a
source .env
set +a

[[ -n "${DATABASE_URL:-}" ]] \
  || fail "DATABASE_URL is empty"

log "✅ DATABASE_URL loaded"

step "Step 3: Verify DNS"

retry 3 2 \
  getent hosts dpg-d91naq0js32c739nfgig-a.singapore-postgres.render.com \
  | tee -a "$LOG_FILE" \
  || fail "DNS lookup failed"

log "✅ DNS resolved"

step "Step 4: Verify PostgreSQL port"

retry 5 3 \
  nc -zv dpg-d91naq0js32c739nfgig-a.singapore-postgres.render.com 5432 \
  2>&1 | tee -a "$LOG_FILE" \
  || fail "Port 5432 unreachable"

log "✅ PostgreSQL reachable"

step "Step 5: Verify database"

retry 5 5 \
  psql \
  "postgresql://matrix_user:JNWW8Pvb2zF8n6LxokuvrEHDzuRm2QTj@dpg-d91naq0js32c739nfgig-a.singapore-postgres.render.com:5432/matrix_oicp?sslmode=require" \
  -c "SELECT 1;" \
  >> "$LOG_FILE" 2>&1 \
  || fail "Database connection failed"

log "✅ Database connection successful"

step "Step 6: Prisma db pull"

retry 3 10 \
  pnpm prisma db pull \
  >> "$LOG_FILE" 2>&1 \
  || fail "Prisma db pull failed"

log "✅ Prisma introspection successful"

cleanup_port() {
  local port="$1"

  if lsof -i :"$port" >/dev/null 2>&1; then
    log "⚠️ Port $port is in use"

    local pids
    pids=$(lsof -ti :"$port")

    log "Stopping PID(s): $pids"

    kill -TERM $pids 2>/dev/null || true

    sleep 3

    if lsof -i :"$port" >/dev/null 2>&1; then
      log "Force killing remaining process(es)..."
      kill -9 $pids 2>/dev/null || true
    fi
  fi

  if lsof -i :"$port" >/dev/null 2>&1; then
    fail "Could not free port $port"
  fi

  log "✅ Port $port available"
}

step "Step 7: Prisma generate"

run "pnpm prisma generate" \
  || fail "Prisma generate failed"

log "✅ Prisma Client generated"

log "Checking port 4000..."

if lsof -i :4000 >/dev/null 2>&1; then
  log "⚠️ Port 4000 in use. Stopping existing process..."

  PID=$(lsof -ti :4000)

  kill -9 "$PID" || true

  sleep 2
fi

step "Step 8: Cleanup existing API"

pkill -f "src/server.js" 2>/dev/null || true

cleanup_port 4000

log "✅ Existing API cleaned up"

step "Step 9: Start API"

log "📄 Log file: $LOG_FILE"

pnpm --filter api dev &
API_PID=$!

log "✅ API started with PID $API_PID"

wait $API_PID
