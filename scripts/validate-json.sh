#!/usr/bin/env bash

set -e

echo "Validating JSON files..."

find . \
  -name "*.json" \
  -not -path "*/node_modules/*" \
  -not -path "*/.next/*" \
  -not -path "*/dist/*" \
  -not -path "*/coverage/*" \
  -print0 | while IFS= read -r -d '' file; do
    node -e "
      JSON.parse(require('fs').readFileSync(process.argv[1], 'utf8'));
      console.log('OK:', process.argv[1]);
    " "$file"
done

echo
echo "All JSON files are valid."
