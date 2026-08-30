#!/usr/bin/env bash
set -euo pipefail

git safe-pull
pnpm install

pnpm lint

git status
git clean -nd

bash scripts/check-untracked-source.sh

pnpm build
pnpm -r test

git status

echo "✅ Repository validation complete"
