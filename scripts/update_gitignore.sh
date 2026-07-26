#!/bin/bash

set -e

touch .gitignore

patterns=(
  ".venv/"
  "__pycache__/"
  "*.pyc"

  ".report.env"

  "logs/"

  "apps/api/coverage/"

  "journals/metrics/*.csv"
  "journals/weekly/*.pdf"
)

for pattern in "${patterns[@]}"
do
    grep -qxF "$pattern" .gitignore || echo "$pattern" >> .gitignore
done

echo ".gitignore updated"
