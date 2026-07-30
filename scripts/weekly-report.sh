#!/bin/bash

set -e

cd ~/projects
# shellcheck disable=SC1091
source .venv/bin/activate
# shellcheck disable=SC1091
source .report.env

./scripts/check_env.py

run_step() {
    local description="$1"
    shift

    if ! "$@"; then
        python scripts/send_alert_graph.py "$description failed"
        exit 1
    fi
}

run_step "Metrics collection" \
    ./scripts/collect-metrics.sh

run_step "Chart generation" \
    python scripts/charts.py

run_step "Report generation" \
    python scripts/generate_report.py

run_step "PDF export" \
    python scripts/export_pdf.py

run_step "PDF validation" \
    python scripts/validate_pdf.py

run_step "Email delivery" \
    python scripts/email_report_graph.py

REPORT="journals/weekly/week-$(date +%G-W%V).md"

echo
echo "✅ Weekly report generated successfully"
echo "$REPORT"
