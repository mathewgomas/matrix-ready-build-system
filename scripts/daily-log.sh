#!/bin/bash

TODAY=$(date +%F)
FILE="journals/daily/$TODAY.md"

cat > "$FILE" <<EOF
# Daily Journal

Date: $(date)

## Git Activity

$(git log --since="24 hours ago" --pretty=format:"- %s")

## Completed

- [ ]

## Issues

- [ ]

## Tomorrow

- [ ]

EOF

echo "Created $FILE"
