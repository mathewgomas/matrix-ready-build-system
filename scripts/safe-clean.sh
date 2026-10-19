#!/usr/bin/env bash
set -euo pipefail

echo "Checking untracked files..."

UNTRACKED=$(git ls-files --others --exclude-standard)

if [ -z "$UNTRACKED" ]; then
  echo "✅ No untracked files"
  exit 0
fi

echo "Found untracked files:"
echo "$UNTRACKED"
echo

if echo "$UNTRACKED" | grep -E '\.(ts|tsx|js|jsx|json|yaml|yml|prisma)$|/$'; then
  echo "❌ Source files or directories detected."
  echo "Review before running git clean."
  exit 1
fi

echo "✅ Only non-source files detected"
echo "Safe to clean."
