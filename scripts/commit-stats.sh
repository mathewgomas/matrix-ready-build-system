#!/bin/bash

COMMITS=$(git log --since="7 days ago" --pretty=format:"%s")

FEATURES=$(echo "$COMMITS" | grep -icE "^feat:|^add ")
FIXES=$(echo "$COMMITS" | grep -icE "^fix:|fix|correct")
TOOLING=$(echo "$COMMITS" | grep -icE "workflow|automation|hook|metrics|ci")
QUALITY=$(echo "$COMMITS" | grep -icE "quality|cleanup|format|type safety|refactor")

echo "Features=$FEATURES"
echo "Fixes=$FIXES"
echo "Tooling=$TOOLING"
echo "Quality=$QUALITY"
