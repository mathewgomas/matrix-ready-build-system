#!/usr/bin/env bash
set -u

cd "$(dirname "$0")/.." || exit 1

status=0

for project in free pro; do
  echo "=== $project ==="

  fuser -k 3001/tcp 4000/tcp 2>/dev/null || true
  rm -rf apps/web/.next/dev

  avail=$(awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo)

  echo "Available memory: ${avail} MiB"

  if [ "$avail" -lt 1500 ]; then
    echo "WARNING: low memory, expect slow tests"
  fi

  pnpm exec playwright test --project="$project" || status=1
done

exit $status
