#!/usr/bin/env bash
set -euo pipefail

for file in .env apps/api/.env
do
  [ -f "$file" ] || continue

  sed -i \
  -e 's/&/\&/g' \
  -e 's/</</g' \
  -e 's/>/>/g' \
  -e 's/"/"/g' \
  "$file"

  echo "✅ Fixed $file"
done
