#!/usr/bin/env bash
set -euo pipefail

echo "Select recovery target:"
echo "1) Restore latest working tree patch"
echo "2) Restore latest .env files"
echo "3) Restore latest Prisma schema"
echo "4) Full workspace reset (safe cache purge & reinstall)"
read -r -p "Enter choice [1-4]: " choice

case "$choice" in
  1)
    LATEST_PATCH=$(ls -1t .recovery/snapshots/worktree_*.patch 2>/dev/null | head -n 1)
    if [ -n "$LATEST_PATCH" ]; then
      git apply "$LATEST_PATCH"
      echo "✅ Applied $LATEST_PATCH"
    else
      echo "❌ No patch found"
    fi
    ;;
  2)
    cp -v .recovery/env_backups/.env.bak .env 2>/dev/null || true
    cp -v .recovery/env_backups/apps_api_.env.bak apps/api/.env 2>/dev/null || true
    echo "✅ Environment files restored"
    ;;
  3)
    LATEST_SCHEMA=$(ls -1t .recovery/prisma/schema_*.prisma.bak 2>/dev/null | head -n 1)
    if [ -n "$LATEST_SCHEMA" ]; then
      cp -v "$LATEST_SCHEMA" prisma/schema.prisma
      pnpm db:generate
      echo "✅ Schema restored and client generated"
    fi
    ;;
  4)
    pnpm dev:clean
    rm -rf node_modules apps/*/.next .turbo
    pnpm install
    pnpm db:generate
    echo "✅ Workspace rebuilt"
    ;;
  *)
    echo "Invalid selection"
    exit 1
    ;;
esac
