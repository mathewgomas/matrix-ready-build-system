#!/bin/bash

set -e

touch .gitignore

patterns=(
  ".venv/"
  "__pycache__/"
  "*.pyc"
  "logs/"
  "apps/api/coverage/"
  "journals/weekly/*.pdf"
  ".report.env"
)

for pattern in "${patterns[@]}"
do
    grep -qxF "$pattern" .gitignore || echo "$pattern" >> .gitignore
done

echo ".gitignore updated"
