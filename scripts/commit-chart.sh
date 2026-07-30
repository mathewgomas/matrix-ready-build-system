#!/bin/bash

COMMITS=$(git log --since="7 days ago" --pretty=format:"%s")

FEATURES=$(echo "$COMMITS" | grep -icE "^feat:|^add ")
FIXES=$(echo "$COMMITS" | grep -icE "^fix:|fix|correct")
TOOLING=$(echo "$COMMITS" | grep -icE "workflow|automation|hook|metrics|ci")
QUALITY=$(echo "$COMMITS" | grep -icE "quality|cleanup|format|type safety|refactor")

TOTAL=$((FEATURES + FIXES + TOOLING + QUALITY))

pct() {
  if [ "$TOTAL" -eq 0 ]; then
    echo "0"
  else
    echo $((100 * $1 / TOTAL))
  fi
}

echo "### Legend"
echo
echo "🟩 Features"
echo "🟥 Fixes"
echo "🟦 Tooling & Automation"
echo "🟨 Refactoring & Quality"
echo

echo '```text'

printf "🟩 Features %-3s %3s%% %s\n" \
  "$FEATURES" \
  "$(pct "$FEATURES")" \
  "$(printf '%*s' "$FEATURES" '' | tr ' ' '#')"

printf "🟥 Fixes    %-3s %3s%% %s\n" \
  "$FIXES" \
  "$(pct "$FIXES")" \
  "$(printf '%*s' "$FIXES" '' | tr ' ' '#')"

printf "🟦 Tooling  %-3s %3s%% %s\n" \
  "$TOOLING" \
  "$(pct "$TOOLING")" \
  "$(printf '%*s' "$TOOLING" '' | tr ' ' '#')"

printf "🟨 Quality  %-3s %3s%% %s\n" \
  "$QUALITY" \
  "$(pct "$QUALITY")" \
  "$(printf '%*s' "$QUALITY" '' | tr ' ' '#')"

echo '```' 
