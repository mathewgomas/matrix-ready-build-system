#!/bin/bash

set -e

cd ~/projects

source .venv/bin/activate
source .report.env

python scripts/send_alert_graph.py \
"Automated alert test"

echo
echo "Recent alerts:"
tail -5 logs/report-alerts.log
