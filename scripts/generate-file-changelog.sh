#!/usr/bin/env bash
set -euo pipefail

BASE_BRANCH=${1:-main}

mapfile -t CHANGED_FILES < <(
  git diff --name-only "origin/$BASE_BRANCH...HEAD"
)

./scripts/generate-changelog.sh "$BASE_BRANCH" "${CHANGED_FILES[@]}"
