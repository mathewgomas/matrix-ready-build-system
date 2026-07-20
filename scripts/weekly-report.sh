#!/bin/bash

WEEK=$(date +%Y-%W)
FILE="journals/weekly/week-$WEEK.md"

cat > "$FILE" <<EOF
# Weekly Journal

Generated: $(date)

## Git Activity

$(git log --since="1 week ago" --pretty=format:"- %s")

## Commit Count

$(git rev-list --count HEAD --since="1 week ago" 2>/dev/null || true)

EOF

echo "Created $FILE"
