#!/bin/bash
mkdir -p "$(dirname "${BASH_SOURCE[0]}")/../journals/metrics" journals/metrics

set -euo pipefail

WEEK=$(date +%G-W%V)

CSV_FILE="journals/metrics/weekly-metrics.csv"

if [ ! -f "$CSV_FILE" ]; then
  echo "week,commits,files_changed,lines_changed,todos,coverage,warnings,format,lint,build,test,e2e" \
    > "$CSV_FILE"
fi

COMMITS=$(git rev-list --count --since="1 week ago" HEAD)

FILES=$(git log \
  --since="1 week ago" \
  --name-only \
  --pretty="" \
  | sort -u \
  | wc -l)

LINES=$(git log \
  --since="1 week ago" \
  --numstat \
  --pretty="" \
  | awk '{added+=$1; removed+=$2} END {print added+removed}')

  TODOS=$(
  (grep -R "TODO" apps scripts journals 2>/dev/null || true) \
  | wc -l
)
if [ "${DEBUG:-false}" = "true" ]; then
  echo "COMMITS=$COMMITS"
  echo "FILES=$FILES"
  echo "LINES=$LINES"
  echo "TODOS=$TODOS"
fi

WARNINGS=0
COVERAGE="N/A"

FORMAT_STATUS="PASS"
LINT_STATUS="PASS"
BUILD_STATUS="PASS"
TEST_STATUS="PASS"
E2E_STATUS="SKIPPED"

pnpm format:check >/dev/null 2>&1 || FORMAT_STATUS="FAIL"
pnpm lint >/dev/null 2>&1 || LINT_STATUS="FAIL"
pnpm build > /tmp/build.log 2>&1 || BUILD_STATUS="FAIL"
pnpm test >/dev/null 2>&1 || TEST_STATUS="FAIL"

pnpm --filter api test:coverage > /tmp/coverage.log 2>&1 || true

COVERAGE=$(
  grep "All files" /tmp/coverage.log \
    | awk -F'|' '{gsub(/ /,"",$5); print $5}' \
    || true
)

COVERAGE=${COVERAGE:-N/A}

if [ "${RUN_E2E:-false}" = "true" ]; then
  E2E_STATUS="PASS"
  pnpm test:e2e > /tmp/e2e.log 2>&1 || E2E_STATUS="FAIL"
fi

if [ -f "$CSV_FILE" ]; then
  grep -v "^$WEEK," "$CSV_FILE" > /tmp/weekly-metrics.csv
  mv /tmp/weekly-metrics.csv "$CSV_FILE"
fi

echo "$WEEK,$COMMITS,$FILES,$LINES,$TODOS,$COVERAGE,$WARNINGS,$FORMAT_STATUS,$LINT_STATUS,$BUILD_STATUS,$TEST_STATUS,$E2E_STATUS" \
>> "$CSV_FILE"

echo "Metrics recorded for week $WEEK"


