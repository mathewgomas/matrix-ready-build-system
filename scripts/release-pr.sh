#!/usr/bin/env bash
set -euo pipefail

DRY_RUN=${DRY_RUN:-false}

BRANCH=$(git branch --show-current)

if [ "$BRANCH" = "main" ]; then
    echo "Do not create PRs from main"
    exit 1
fi

echo "==> Git status"
git status --short

if [ -n "$(git status --porcelain)" ]; then
    echo "Warning: uncommitted changes exist"
fi

echo "==> Running ShellCheck"
pnpm check:shell

echo "==> Running lint"
pnpm lint

echo "==> Running typecheck"
pnpm typecheck

echo "==> Running Playwright tests"
pnpm exec playwright test

echo "==> Pushing branch"
git push

echo "==> Generating changelog"

CHANGELOG=$(./scripts/generate-changelog.sh)

echo "==> Checking for existing PR"

PR_COUNT=$(gh pr list \
    --head "$BRANCH" \
    --base main \
    --json number \
    --jq 'length')

if [ "$PR_COUNT" -gt 0 ]; then
    PR_NUMBER=$(gh pr list \
        --head "$BRANCH" \
        --base main \
        --json number \
        --jq '.[0].number')

    echo "Updating PR description..."

    if [ "$DRY_RUN" = "true" ]; then
        echo "[DRY RUN] Would update PR #$PR_NUMBER"
    else
        gh pr edit "$PR_NUMBER" \
            --body "$CHANGELOG"
    fi

    PR_URL=$(gh pr list \
        --head "$BRANCH" \
        --base main \
        --json url \
        --jq '.[0].url')

    echo "PR already exists:"
    echo "$PR_URL"

else

    if [ "$DRY_RUN" = "true" ]; then
        echo "[DRY RUN] Would create PR for $BRANCH"
    else
        echo "Creating PR for $BRANCH"

        gh pr create \
    --base main \
    --head "$BRANCH" \
    --title "$(git log -1 --pretty=%s)" \
    --body "$CHANGELOG"

        PR_URL=$(gh pr list \
            --head "$BRANCH" \
            --base main \
            --json url \
            --jq '.[0].url')

        echo "Created:"
        echo "$PR_URL"
    fi
fi

echo
echo "================================="
echo "Branch : $BRANCH"
echo "Status : SUCCESS"
echo "================================="
