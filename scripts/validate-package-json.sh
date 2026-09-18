#!/usr/bin/env bash

set -e

echo "Validating package.json files..."

find . \
  -name package.json \
  -not -path "*/node_modules/*" \
  -print0 |
while IFS= read -r -d '' file; do
  node -e "
    JSON.parse(require('fs').readFileSync('$file','utf8'));
    console.log('OK:', '$file');
  "
done

echo "All package.json files are valid."
