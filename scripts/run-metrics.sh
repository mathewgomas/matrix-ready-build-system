#!/bin/bash

set -euo pipefail

echo "Checking collect-metrics.sh syntax..."
bash -n scripts/collect-metrics.sh

echo "Generating metrics..."
bash scripts/collect-metrics.sh

echo "Validating metrics..."
bash scripts/test-metrics.sh

echo "✅ Metrics workflow completed"
