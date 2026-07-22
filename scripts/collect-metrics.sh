#!/bin/bash

WEEK=$(date +%G-W%V)

CSV_FILE="journals/metrics/weekly-metrics.csv"

if [ ! -f "$CSV_FILE" ]; then
  echo "week,commits,files_changed,lines_changed,todos,warnings,format,lint,build,test,e2e" \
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

TODOS=$(grep -R "TODO" apps packages 2>/dev/null | wc -l)

WARNINGS=0

FORMAT_STATUS="PASS"
LINT_STATUS="PASS"
BUILD_STATUS="PASS"
TEST_STATUS="PASS"
E2E_STATUS="SKIPPED"

pnpm format:check >/dev/null 2>&1 || FORMAT_STATUS="FAIL"
pnpm lint >/dev/null 2>&1 || LINT_STATUS="FAIL"
pnpm build > /tmp/build.log 2>&1 || BUILD_STATUS="FAIL"
pnpm test >/dev/null 2>&1 || TEST_STATUS="FAIL"

if [ "$RUN_E2E" = "true" ]; then
  E2E_STATUS="PASS"
  pnpm test:e2e > /tmp/e2e.log 2>&1 || E2E_STATUS="FAIL"
fi

if [ -f "$CSV_FILE" ]; then
  grep -v "^$WEEK," "$CSV_FILE" > /tmp/weekly-metrics.csv
  mv /tmp/weekly-metrics.csv "$CSV_FILE"
fi

echo "$WEEK,$COMMITS,$FILES,$LINES,$TODOS,$WARNINGS,$FORMAT_STATUS,$LINT_STATUS,$BUILD_STATUS,$TEST_STATUS,$E2E_STATUS" \
>> "$CSV_FILE"

echo "Metrics recorded for week $WEEK"
