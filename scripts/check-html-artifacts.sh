#!/usr/bin/env bash

set -e

echo "Checking source files..."

if grep -R -n -E '&lt;|&gt;|<br>' \
  apps packages \
  --include='*.ts' \
  --include='*.tsx'
then
  echo "❌ HTML artifacts detected"
  exit 1
fi

echo "✅ Clean"
