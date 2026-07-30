#!/usr/bin/env bash
# shellcheck disable=SC2034

IFS=',' read -r \
  WEEK \
  COMMITS \
  FILES \
  WARNINGS \
  FORMAT \
  LINT \
  BUILD \
  TEST
  E2E \
< <(tail -n 1 journals/metrics/weekly-metrics.csv)

FOUND=false

if (( TODOS > 1000 )); then
  echo "- High TODO count ($TODOS) indicates significant technical debt."
  FOUND=true
fi

COV=${COVERAGE%.*}

if [ "$COV" != "N/A" ] && [ "$COV" -lt 50 ]; then
  echo "- Test coverage remains low at ${COVERAGE}%."
  FOUND=true
fi

if [ "$E2E" != "PASS" ]; then
  echo "- End-to-end automation is not fully passing ($E2E)."
  FOUND=true
fi

if [ "$FOUND" = false ]; then
  echo "- No significant blockers identified."
fi
