#!/usr/bin/env bash
set -euo pipefail

for file in .env apps/api/.env
do
  [ -f "$file" ] || continue

  sed -i \
    -e 's/&amp;/\&/g' \
    -e 's/&lt;/</g' \
    -e 's/&gt;/>/g' \
    -e 's/&quot;/"/g' \
    "$file"

  echo "✅ Fixed $file"
done
