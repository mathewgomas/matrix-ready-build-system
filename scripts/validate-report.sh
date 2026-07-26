#!/bin/bash

FILE="$1"

echo "Checking $FILE..."

# HTML entities
grep -q '&amp;' "$FILE" && echo "WARNING: Found &amp;"
grep -q '&lt;' "$FILE" && echo "WARNING: Found &lt;"
grep -q '&gt;' "$FILE" && echo "WARNING: Found &gt;"

# Duplicate sections
grep '^## ' "$FILE" | sort | uniq -d

echo "Validation complete."
