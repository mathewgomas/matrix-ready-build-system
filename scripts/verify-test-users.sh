#!/usr/bin/env bash
set -eo pipefail

echo "🔍 Running preflight test-user and token validation..."

# 1. Check API reachable
API_URL="${API_URL:-http://127.0.0.1:4000}"
curl -fsS "${API_URL}/health" >/dev/null 2>&1 || curl -fsS "${API_URL}/api/health" >/dev/null 2>&1 || {
  echo "❌ API is not reachable at ${API_URL}"
  exit 1
}
echo "✅ API reachable at ${API_URL}"

# Helper to decode JWT payload safely
decode_jwt_role() {
  local auth_file="$1"
  if [ ! -f "$auth_file" ]; then
    echo "MISSING_FILE"
    return
  fi

  local raw_jwt
  raw_jwt=$(grep -oE 'eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+' "$auth_file" | head -n1 || true)

  if [ -z "$raw_jwt" ]; then
    echo "NO_TOKEN"
    return
  fi

  local payload
  payload=$(echo "$raw_jwt" | cut -d. -f2)
  local pad=$(( (4 - ${#payload} % 4) % 4 ))
  if [ $pad -ne 0 ]; then
    payload="${payload}$(printf '=%.0s' $(seq 1 $pad))"
  fi

  echo "$payload" | tr '_-' '/+' | base64 -d 2>/dev/null | jq -r '.role // "EMPTY"'
}

# 2. Validate token claims
declare -A EXPECTED_ROLES=(
  ["playwright/.auth/free.json"]="FREE"
  ["playwright/.auth/pro.json"]="PRO"
  ["playwright/.auth/admin.json"]="ADMIN"
)

FAILED=0
for auth_file in "${!EXPECTED_ROLES[@]}"; do
  expected="${EXPECTED_ROLES[$auth_file]}"
  actual=$(decode_jwt_role "$auth_file")

  if [ "$actual" == "MISSING_FILE" ]; then
    echo "⚠️  $auth_file not found (run pnpm auth:refresh first)"
    FAILED=1
  elif [ "$actual" == "NO_TOKEN" ]; then
    echo "❌ $auth_file contains no valid JWT token"
    FAILED=1
  elif [ "$actual" != "$expected" ]; then
    echo "❌ Role mismatch in $auth_file: expected '$expected', found '$actual'"
    FAILED=1
  else
    echo "✅ $auth_file -> Role confirmed: '$actual'"
  fi
done

if [ $FAILED -ne 0 ]; then
  echo "❌ Preflight verification failed. Aborting test execution."
  exit 1
fi

echo "🚀 All test roles and tokens verified successfully."
