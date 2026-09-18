#!/usr/bin/env bash

files=$(git diff --cached --name-only \
  --diff-filter=ACM \
  | grep -E '\.(ts|tsx|js|jsx)$')

[ -z "$files" ] && exit 0

for file in $files; do
  sed -i \
    -e 's/&lt;/</g' \
    -e 's/&gt;/>/g' \
    -e 's/=&gt;/=>/g' \
    -e 's/&quot;/"/g' \
    -e "s/&#39;/'/g" \
    "$file"

  git add "$file"
done
