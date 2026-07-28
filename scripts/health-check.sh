#!/usr/bin/env bash

set -euo pipefail

API_URL="${API_URL:-http://localhost:4000}"

echo "Checking API health at $API_URL/health ..."

if ! response=$(curl -fs "$API_URL/health"); then
  echo "❌ Health check failed"
  exit 1
fi

echo "$response"

echo "$response" | grep -q '"success":true' || {
  echo "❌ API returned unexpected response"
  exit 1
}

echo "✅ API health check passed"
