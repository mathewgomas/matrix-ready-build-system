#!/bin/bash

set -euo pipefail

EXPECTED_HEADER="week,commits,files_changed,lines_changed,todos,coverage,warnings,format,lint,build,test,e2e"

echo "Checking syntax..."
bash -n scripts/collect-metrics.sh

echo "Running metrics..."
bash scripts/collect-metrics.sh

echo "Checking CSV exists..."
test -f journals/metrics/weekly-metrics.csv

ACTUAL_HEADER=$(head -n 1 journals/metrics/weekly-metrics.csv)

if [ "$ACTUAL_HEADER" != "$EXPECTED_HEADER" ]; then
  echo "CSV header mismatch"
  echo
  echo "Expected:"
  echo "$EXPECTED_HEADER"
  echo
  echo "Actual:"
  echo "$ACTUAL_HEADER"
  exit 1
fi

echo "CSV header OK"

awk -F',' '
NR > 1 && NF != 12 {
  print "Invalid row:", $0
  exit 1
}
' journals/metrics/weekly-metrics.csv

echo "CSV structure OK"

awk -F',' '
NR > 1 && NF != 12 {
  print "Invalid row:", $0
  exit 1
}
' journals/metrics/weekly-metrics.csv

LATEST_ROW=$(tail -n 1 journals/metrics/weekly-metrics.csv)

if [ "$LATEST_ROW" = "$EXPECTED_HEADER" ]; then
  echo "No metrics row generated"
  exit 1
fi

echo "Metrics row OK"

COVERAGE_VALUE=$(echo "$LATEST_ROW" | cut -d',' -f6)

if [ -z "$COVERAGE_VALUE" ] || [ "$COVERAGE_VALUE" = "N/A" ]; then
  echo "Coverage value missing"
  exit 1
fi

echo "Coverage value OK"

COLUMN_COUNT=$(echo "$LATEST_ROW" | awk -F',' '{print NF}')

if [ "$COLUMN_COUNT" -ne 12 ]; then
  echo "Expected 12 columns but found $COLUMN_COUNT"
  exit 1
fi

echo "Column count OK"

echo "Latest row:"
echo "$LATEST_ROW"

echo "Header found:"
echo "$ACTUAL_HEADER"

echo "Checking header..."
head -1 journals/metrics/weekly-metrics.csv \
| grep -q "week,commits"

echo "Checking latest row..."
tail -1 journals/metrics/weekly-metrics.csv

echo "Metrics test passed"
