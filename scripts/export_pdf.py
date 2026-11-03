#!/usr/bin/env python3

from pathlib import Path
from reportlab.platypus import SimpleDocTemplate, Preformatted
from reportlab.lib.styles import getSampleStyleSheet
import csv

ROOT = Path.home() / "projects"

with open(ROOT / "journals/metrics/weekly-metrics.csv") as f:
    week = list(csv.DictReader(f))[-1]["week"]

md_file = ROOT / f"journals/weekly/week-{week}.md"
pdf_file = ROOT / f"journals/weekly/week-{week}.pdf"

content = md_file.read_text()

styles = getSampleStyleSheet()

doc = SimpleDocTemplate(str(pdf_file))
story = [Preformatted(content, styles["Code"])]

doc.build(story)

print(f"PDF created: {pdf_file}")
