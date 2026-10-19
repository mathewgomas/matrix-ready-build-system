#!/bin/bash

FILE="$1"

echo "Checking $FILE..."

# HTML entities
grep -q '&' "$FILE" && echo "WARNING: Found &"
grep -q '<' "$FILE" && echo "WARNING: Found <"
grep -q '>' "$FILE" && echo "WARNING: Found >"

# Duplicate sections
grep '^## ' "$FILE" | sort | uniq -d

echo "Validation complete."
