#!/bin/bash

set -e

cd ~/projects
# shellcheck disable=SC1091
source .venv/bin/activate
# shellcheck disable=SC1091
source .report.env

python scripts/validate_pdf.py

python scripts/send_alert_graph.py \
"Daily health check successful"

echo "Health check completed"
