#!/usr/bin/env bash
set -euo pipefail

echo "==> Git status"
git status --short

echo "==> Running lint"
pnpm lint

echo "==> Running typecheck"
pnpm typecheck

echo "==> Running Playwright tests"
pnpm exec playwright test

echo "==> Pushing branch"
git push

BRANCH=$(git branch --show-current)

echo "==> Checking for existing PR"

if gh pr list \
    --head "$BRANCH" \
    --base main \
    --json number \
    --jq 'length > 0' | grep -q true
then
    echo "PR already exists for $BRANCH"
else
    echo "Creating PR for $BRANCH"

    gh pr create \
        --base main \
        --head "$BRANCH" \
        --fill
fi


echo "==> Done"
