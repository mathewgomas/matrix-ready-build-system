#!/usr/bin/env python3

from pathlib import Path
from pypdf import PdfReader
import csv

ROOT = Path.home() / "projects"

with open(ROOT / "journals/metrics/weekly-metrics.csv") as f:
    week = list(csv.DictReader(f))[-1]["week"]

pdf_file = ROOT / f"journals/weekly/week-{week}.pdf"

if not pdf_file.exists():
    raise FileNotFoundError(
        f"Missing PDF: {pdf_file}"
    )

reader = PdfReader(str(pdf_file))

text = ""

for page in reader.pages:
    page_text = page.extract_text()
    if page_text:
        text += page_text

required_sections = [
    "Weekly Metrics",
    "Executive Summary",
]

for section in required_sections:
    if section not in text:
        raise RuntimeError(
            f"Missing section: {section}"
        )

print("PDF validation passed")
