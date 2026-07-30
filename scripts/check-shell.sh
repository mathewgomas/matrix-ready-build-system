#!/usr/bin/env bash
set -e

find scripts -name "*.sh" -exec bash -n {} +
find scripts -name "*.sh" -exec shellcheck {} +

echo "✅ Shell checks passed"
