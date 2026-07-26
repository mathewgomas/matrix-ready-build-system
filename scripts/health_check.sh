#!/bin/bash

set -e

cd ~/projects

source .venv/bin/activate
source .report.env

python scripts/validate_pdf.py

python scripts/send_alert_graph.py \
"Daily health check successful"

echo "Health check completed"
