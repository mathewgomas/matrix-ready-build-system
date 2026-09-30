#!/usr/bin/env bash

set -euo pipefail

API_URL="${API_URL:-http://127.0.0.1:4000/health}"
MAX_RETRIES="${MAX_RETRIES:-30}"
DELAY="${DELAY:-2}"

echo "Waiting for API: $API_URL"

for ((i=1; i<=MAX_RETRIES; i++)); do
  if curl -fsS "$API_URL" >/dev/null 2>&1; then
    echo "API ready"
    exit 0
  fi

  echo "Attempt $i/$MAX_RETRIES: API not ready"
  sleep "$DELAY"
done

echo "API failed to become ready"
exit 1

