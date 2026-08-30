#!/usr/bin/env bash
set -euo pipefail

ACTION="${1:-all}"
RECOVERY_ROOT=".recovery"

heal_ports() {
  echo "🧹 [1/4] Terminating processes on ports 3000, 3001, 4000..."
  fuser -k 3000/tcp 3001/tcp 4000/tcp 2>/dev/null || true
  echo "✅ Ports freed."
}

heal_env() {
  echo "🔄 [2/4] Restoring .env files from backup..."
  if [ -d "$RECOVERY_ROOT/env" ]; then
    [ -f "$RECOVERY_ROOT/env/.env.bak" ] && cp -v "$RECOVERY_ROOT/env/.env.bak" .env
    [ -f "$RECOVERY_ROOT/env/apps_api_.env.bak" ] && cp -v "$RECOVERY_ROOT/env/apps_api_.env.bak" apps/api/.env
    [ -f "$RECOVERY_ROOT/env/apps_web_.env.local.bak" ] && cp -v "$RECOVERY_ROOT/env/apps_web_.env.local.bak" apps/web/.env.local
    echo "✅ Environment files restored."
  else
    echo "⚠️ No .recovery/env backup directory found."
  fi
}

heal_schema() {
  echo "🔄 [3/4] Restoring Prisma schema..."
  if [ -f "$RECOVERY_ROOT/prisma/schema.latest.prisma.bak" ]; then
    cp -v "$RECOVERY_ROOT/prisma/schema.latest.prisma.bak" prisma/schema.prisma
  fi
  echo "⚙️ Regenerating Prisma client..."
  pnpm db:generate
  echo "✅ Schema and client healed."
}

heal_workspace() {
  heal_ports
  echo "🧼 [4/4] Purging build caches..."
  rm -rf apps/web/.next .turbo
  heal_schema
  echo "✅ Full workspace healed and ready."
}

case "$ACTION" in
  ports)  heal_ports ;;
  env)    heal_env ;;
  schema) heal_schema ;;
  all)    heal_workspace ;;
  *)
    echo "❌ Unknown action: $ACTION"
    echo "Usage: bash scripts/recovery/self-heal.sh [ports|env|schema|all]"
    exit 1
    ;;
esac
