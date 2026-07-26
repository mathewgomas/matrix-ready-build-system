#!/usr/bin/env python3

import os
import csv
import smtplib
from pathlib import Path
from email.message import EmailMessage

ROOT = Path.home() / "projects"

with open(ROOT / "journals/metrics/weekly-metrics.csv") as f:
    week = list(csv.DictReader(f))[-1]["week"]

pdf_file = ROOT / f"journals/weekly/week-{week}.pdf"

msg = EmailMessage()

msg["Subject"] = f"Weekly Engineering Report - {week}"
msg["From"] = os.environ["REPORT_EMAIL"]
msg["To"] = os.environ["REPORT_RECIPIENT"]

msg.set_content(
    f"Attached is the weekly engineering report for {week}."
)

with open(pdf_file, "rb") as f:
    msg.add_attachment(
        f.read(),
        maintype="application",
        subtype="pdf",
        filename=pdf_file.name,
    )

smtp = smtplib.SMTP("smtp.office365.com", 587)
smtp.starttls()

smtp.login(
    os.environ["REPORT_EMAIL"],
    os.environ["REPORT_PASSWORD"],
)

smtp.send_message(msg)

smtp.quit()

print(f"Email sent: {pdf_file.name}")
