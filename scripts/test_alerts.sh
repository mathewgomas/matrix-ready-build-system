#!/bin/bash

set -e

cd ~/projects

# shellcheck disable=SC1091
source .venv/bin/activate
# shellcheck disable=SC1091
source .report.env

python scripts/send_alert_graph.py \
"Automated alert test"

echo
echo "Recent alerts:"
tail -5 logs/report-alerts.log
