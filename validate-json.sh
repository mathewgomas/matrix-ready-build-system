#!/usr/bin/env bash
set -euo pipefail

find . -type d \( -name ".venv" -o -name "node_modules" -o -name ".git" -o -name ".husky" \) -prune -o \
  -type f -name "package.json" -print0 | while IFS= read -r -d '' file; do
    if jq . "$file" > /dev/null 2>&1; then
      echo "Valid JSON: $file"
    else
      echo "Invalid JSON: $file"
      exit 1
    fi
done
