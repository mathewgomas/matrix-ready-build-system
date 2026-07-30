#!/usr/bin/env bash
set -euo pipefail

echo "Checking shell scripts..."

find scripts -name "*.sh" -print0 |
while IFS= read -r -d '' file; do
  echo "Checking: $file"
  bash -n "$file"
done

echo "✅ Syntax checks passed"
