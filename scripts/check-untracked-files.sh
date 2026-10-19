#!/usr/bin/env bash
set -euo pipefail

UNTRACKED=$(git ls-files --others --exclude-standard)

if [ -n "$UNTRACKED" ]; then
  echo "❌ Untracked files detected:"
  echo "$UNTRACKED"
  exit 1
fi

echo "✅ No untracked files"
