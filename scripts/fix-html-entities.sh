#!/usr/bin/env bash

echo "Fixing HTML entities..."

find apps packages \
  -type f \
  \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" \) \
  -exec sed -i \
    -e 's/&lt;/</g' \
    -e 's/&gt;/>/g' \
    -e 's/=&gt;/=>/g' \
    -e 's/&quot;/"/g' \
    -e "s/&#39;/'/g" \
    {} +

echo "Done."
