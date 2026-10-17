#!/usr/bin/env bash
set -e

find scripts \
  -path 'scripts/.venv' -prune \
  -o -name "*.sh" -type f -print0 |
xargs -0 bash -n

find scripts \
  -path 'scripts/.venv' -prune \
  -o -name "*.sh" -type f -print0 |
xargs -0 shellcheck

echo "✅ Shell checks passed"
