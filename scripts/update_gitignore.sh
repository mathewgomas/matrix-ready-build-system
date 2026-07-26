#!/bin/bash

set -e

RULES_FILE="config/gitignore-rules.txt"

TMP_FILE=$(mktemp)

awk '
/# BEGIN AUTO-GENERATED RULES/ {
    print
    system("cat '"$RULES_FILE"'")
    skip=1
    next
}

/# END AUTO-GENERATED RULES/ {
    skip=0
    print
    next
}

!skip
' .gitignore > "$TMP_FILE"

mv "$TMP_FILE" .gitignore

echo ".gitignore updated"
