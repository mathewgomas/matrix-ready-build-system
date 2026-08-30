#!/usr/bin/env bash
set -euo pipefail

ACTION="${1:-all}"
RECOVERY_ROOT=".recovery"

heal_ports() {
  echo "🧹 Terminating processes on ports 3000, 3001, 4000..."
  fuser -k 3000/tcp 3001/tcp 4000/tcp 2>/dev/null || true
  echo "✅ Ports freed."
}

heal_env() {
  echo "🔄 Restoring and syncing environment configuration..."

  # 1. Restore from backup if present
  if [ -f "$RECOVERY_ROOT/env/.env.bak" ]; then
    echo "📦 Restoring .env from $RECOVERY_ROOT/env/.env.bak..."
    cp -f "$RECOVERY_ROOT/env/.env.bak" .env
  elif [ -f "scripts/setup-env.sh" ]; then
    echo "⚙️ No backup found; running setup-env.sh..."
    bash scripts/setup-env.sh >/dev/null 2>&1 || true
  fi

  # 2. Run validator if available
  if [ -f "scripts/validate-env.sh" ]; then
    bash scripts/validate-env.sh >/dev/null 2>&1 || true
  fi

  # 3. Guarded sync to apps/api/.env
  if [ -f .env ] && [ -d "apps/api" ]; then
    cp -f .env apps/api/.env
    echo "✅ Synced .env -> apps/api/.env"
  fi
}

heal_schema() {
  echo "🔄 Restoring Prisma schema..."
  if [ -f "$RECOVERY_ROOT/prisma/schema.latest.prisma.bak" ]; then
    cp -v "$RECOVERY_ROOT/prisma/schema.latest.prisma.bak" packages/database/prisma/schema.prisma
  fi
  echo "⚙️ Regenerating Prisma client..."
  pnpm --filter @repo/database exec prisma generate
  echo "✅ Schema and client healed."
}

heal_workspace() {
  heal_ports
  heal_env
  echo "🧼 Purging build caches..."
  rm -rf apps/web/.next .turbo
  heal_schema
  echo "✅ Full workspace healed."
}

case "$ACTION" in
  ports)  heal_ports ;;
  env)    heal_env ;;
  schema) heal_schema ;;
  all)    heal_workspace ;;
  *)
    echo "❌ Unknown action: $ACTION"
    exit 1
    ;;
esac
