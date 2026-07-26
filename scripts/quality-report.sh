#!/bin/bash

echo "# Quality Report"

echo "## Lint"
pnpm lint >/tmp/lint.txt 2>&1

if [ $? -eq 0 ]; then
  echo "PASS"
else
  echo "FAIL"
fi

echo "## Build"
pnpm build >/tmp/build.txt 2>&1

if [ $? -eq 0 ]; then
  echo "PASS"
else
  echo "FAIL"
fi
