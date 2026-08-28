#!/usr/bin/env bash
set -euo pipefail

BRANCH=$(git branch --show-current)

gh pr create \
  --base main \
  --head "$BRANCH" \
  --fill
