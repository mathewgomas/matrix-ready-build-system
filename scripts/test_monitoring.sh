#!/bin/bash

set -e

cd ~/projects

source .venv/bin/activate
source .report.env

mv scripts/validate_pdf.py \
   scripts/validate_pdf.py.bak

weekly-report || true

mv scripts/validate_pdf.py.bak \
   scripts/validate_pdf.py

tail -5 logs/report-alerts.log
