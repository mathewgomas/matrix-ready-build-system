#!/bin/bash

set -e

RULES_FILE="config/gitignore-rules.txt"

while IFS= read -r rule
do
    [ -z "$rule" ] && continue

    if ! grep -qxF "$rule" .gitignore; then
        echo "Missing rule: $rule"
        exit 1
    fi

done < "$RULES_FILE"

echo "All gitignore rules present"
