#!/usr/bin/env bash
set -euo pipefail

echo "Generating Prisma client..."
pnpm --filter @repo/database exec prisma generate

echo "Applying migrations..."
pnpm --filter @repo/database exec prisma migrate deploy

echo "✅ Prisma ready"
