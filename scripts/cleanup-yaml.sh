#!/usr/bin/env bash
set -euo pipefail

find .github/workflows -name "*.yml" -o -name "*.yaml" | while read -r file; do
  echo "Cleaning $file"

  # HTML entities
  sed -i 's/&gt;/>/g' "$file"
  sed -i 's/&lt;/</g' "$file"
  sed -i 's/&amp;/\&/g' "$file"
  sed -i 's/&quot;/"/g' "$file"

  # Remove <br> tags
  sed -i 's#<br[^>]*>##g' "$file"

  # Replace HTML links with plain URL
  perl -0777 -i -pe 's#<a[^>]*>(https?://[^<]+)</a>#$1#gms' "$file"
done

echo "YAML cleanup completed"
