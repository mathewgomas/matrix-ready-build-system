#!/bin/bash

TODOS=$(tail -n 1 journals/metrics/weekly-metrics.csv | cut -d',' -f5)

echo "Current TODO count: $TODOS"

if (( TODOS > 3000 )); then
  echo
  echo "Status: High technical debt"
elif (( TODOS > 1000 )); then
  echo
  echo "Status: Moderate technical debt"
else
  echo
  echo "Status: Manageable"
fi
