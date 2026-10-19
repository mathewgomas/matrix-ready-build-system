#!/usr/bin/env bash
set -e

FILES=$(
  git diff --cached --name-only --diff-filter=ACMR \
  | grep -E '\.(ts|tsx|js|jsx)$' || true
)

[ -z "$FILES" ] && exit 0

if grep -HnE '(&lt;|&gt;|&quot;|&#39;|&amp;)' $FILES; then
  echo
  echo "ERROR: HTML entities detected in staged files."
  exit 1
fi

echo "OK: No HTML artifacts detected."
