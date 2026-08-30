#!/usr/bin/env bash
set -euo pipefail

RECOVERY_ROOT=".recovery"
mkdir -p "$RECOVERY_ROOT/snapshots" "$RECOVERY_ROOT/env" "$RECOVERY_ROOT/prisma"

# 1. Uncommitted Git diff snapshot
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  STAMP=$(date +%Y%m%d_%H%M%S)
  git diff HEAD > "$RECOVERY_ROOT/snapshots/diff_$STAMP.patch" 2>/dev/null || true
  # Keep only the 10 most recent snapshots
  ls -1t "$RECOVERY_ROOT/snapshots"/diff_*.patch 2>/dev/null | tail -n +11 | xargs -r rm -f
fi

# 2. Environment file snapshot
for env in .env apps/api/.env apps/web/.env.local .env.e2e; do
  if [ -f "$env" ]; then
    flat_name=$(echo "$env" | tr '/' '_')
    cp "$env" "$RECOVERY_ROOT/env/${flat_name}.bak"
  fi
done

# 3. Prisma schema snapshot
if [ -f "prisma/schema.prisma" ]; then
  cp prisma/schema.prisma "$RECOVERY_ROOT/prisma/schema.latest.prisma.bak"
fi

echo "✅ Automated snapshot completed in .recovery/"
