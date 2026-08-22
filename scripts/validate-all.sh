#!/usr/bin/env bash
set -euo pipefail

echo "=== Install ==="
pnpm install

echo "=== Package Check ==="
pnpm check:package

echo "=== Format Check ==="
pnpm format:check

echo "=== Lint ==="
pnpm lint

echo "=== Build ==="
pnpm build

echo "=== Unit Tests ==="
pnpm test

echo "=== Prisma Generate ==="
pnpm db:generate

echo "=== E2E Tests ==="
pnpm auth:refresh
pnpm test:e2e

echo "✅ All checks passed"
