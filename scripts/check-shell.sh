#!/usr/bin/env bash
set -euo pipefail

find . -type d \( -name ".venv" -o -name "node_modules" -o -name ".git" -o -name ".husky" \) -prune -o \
  -type f -name "*.sh" -print0 | \
  xargs -0 -r shellcheck -S warning

echo "✅ ShellCheck passed"
