#!/usr/bin/env bash
set -e

for file in \
  apps/package.json \
  apps/pnpm-workspace.yaml \
  apps/pnpm-lock.yaml \
  apps/turbo.json
do
  if [ -f "$file" ]; then
    echo "ERROR: Unexpected workspace file: $file"
    exit 1
  fi
done

if [ -d apps/packages ]; then
  echo "ERROR: Unexpected apps/packages directory"
  exit 1
fi

echo "✅ Workspace structure valid"
