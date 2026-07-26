#!/bin/bash

set -e

RULES_FILE="config/gitignore-rules.txt"

touch .gitignore

while IFS= read -r pattern
do
    # Skip blank lines
    [ -z "$pattern" ] && continue

    grep -qxF "$pattern" .gitignore \
        || echo "$pattern" >> .gitignore

done < "$RULES_FILE"

echo ".gitignore updated"
