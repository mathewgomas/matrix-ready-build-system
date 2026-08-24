#!/usr/bin/env bash
set -euo pipefail

find .github/workflows -name "*.yml" -o -name "*.yaml" | while read -r file; do
  echo "Cleaning $file"

  # HTML entities
  sed -i 's/>/>/g' "$file"
  sed -i 's/</</g' "$file"
  sed -i 's/&/\&/g' "$file"
  sed -i 's/"/"/g' "$file"

  # Remove  tags
  sed -i 's#<br[^>]*>##g' "$file"

  # Replace HTML links with plain URL
  perl -0777 -i -pe 's#<a[^>]*>(https?://[^<]+)</a>#$1#gms' "$file"
done

echo "YAML cleanup completed"
