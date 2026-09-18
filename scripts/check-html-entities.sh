#!/usr/bin/env bash

set -e

echo "Checking source files for HTML entities..."

matches=$(
find apps packages \
  -type f \
  \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" \) \
  -not -path "*/node_modules/*" \
  -not -path "*/.next/*" \
  -not -path "*/coverage/*" \
  -not -path "*/dist/*" \
  -not -path "*/build/*" \
  -exec grep -HnE '&lt;|&gt;|&amp;|&quot;|&#39;|=&gt;' {} \; 2>/dev/null
)

if [ -n "$matches" ]; then
  echo
  echo "ERROR: HTML entities detected:"
  echo "$matches"
  exit 1
fi

echo "OK: No HTML entities found."
