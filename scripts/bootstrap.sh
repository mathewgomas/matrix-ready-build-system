#!/usr/bin/env bash
set -euo pipefail

START_TIME=$(date +%s)

bash scripts/setup-db.sh

pnpm install

bash scripts/setup-prisma.sh

pnpm build

END_TIME=$(date +%s)
DURATION=$((END_TIME - START_TIME))

echo
echo "================================="
echo "✅ Bootstrap complete"
echo "⏱ Duration: ${DURATION} seconds"
echo "================================="
echo
echo "Next steps:"
echo "  pnpm dev"
