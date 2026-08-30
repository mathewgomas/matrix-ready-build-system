#!/usr/bin/env bash
set -euo pipefail

SOURCE_FILES=$(git ls-files --others --exclude-standard | grep -E '\.(ts|tsx|js|jsx|prisma)$' || true)

if [ -n "$SOURCE_FILES" ]; then
  echo "❌ Untracked source files detected:"
  echo "$SOURCE_FILES"
  exit 1
fi

echo "✅ No untracked source files"
