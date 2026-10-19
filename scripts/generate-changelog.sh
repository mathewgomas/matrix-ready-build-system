#!/usr/bin/env bash
set -euo pipefail

BASE_BRANCH=${1:-main}
shift || true

echo "## Summary"
echo
echo "Changes included in this PR:"
echo
echo "## Commits"
echo

if [ "$#" -gt 0 ]; then
    git log --oneline "origin/$BASE_BRANCH..HEAD" -- "$@"
else
    git log --oneline "origin/$BASE_BRANCH..HEAD"
fi | while read -r line; do
    echo "- $line"
done
