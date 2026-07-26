#!/bin/bash

COMMITS=$(git log --since="7 days ago" --pretty=format:"%s")

echo "## Features"
echo "$COMMITS" | grep -iE "^feat:|^add " || true

echo
echo "## Fixes"
echo "$COMMITS" | grep -iE "^fix:|fix|correct" || true

echo
echo "## Tooling & Automation"
echo "$COMMITS" | grep -iE "automation|workflow|hook|metrics" || true

echo
echo "## Refactoring & Quality"
echo "$COMMITS" | grep -iE "refactor|cleanup|quality|type safety|format" || true

echo
echo "## Documentation"
echo "$COMMITS" | grep -iE "^docs:" || true
