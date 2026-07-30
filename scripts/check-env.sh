#!/usr/bin/env bash
set -e

if grep -R '&amp;' .env* >/dev/null; then
  echo "ERROR: HTML-encoded values detected in .env"
  exit 1
fi

echo "Environment validation passed"
