#!/bin/bash

set -e

cd ~/projects
# shellcheck disable=SC1091
source .venv/bin/activate
# shellcheck disable=SC1091
source .report.env

echo "=== Weekly System Check ==="

python scripts/validate_pdf.py

python scripts/send_alert_graph.py \
"Weekly monitoring test"

./scripts/rotate_logs.sh

echo "Weekly checks completed successfully"
