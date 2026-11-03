#!/usr/bin/env python3

import base64
import csv
import os
from pathlib import Path

import msal
import requests

ROOT = Path.home() / "projects"

tenant_id = os.environ["GRAPH_TENANT_ID"]
client_id = os.environ["GRAPH_CLIENT_ID"]
client_secret = os.environ["GRAPH_CLIENT_SECRET"]

sender = os.environ["REPORT_EMAIL"]
recipient = os.environ["REPORT_RECIPIENT"]

with open(ROOT / "journals/metrics/weekly-metrics.csv") as f:
    week = list(csv.DictReader(f))[-1]["week"]
    
    pdf_file = ROOT / f"journals/weekly/week-{week}.pdf"

if not pdf_file.exists():
    raise FileNotFoundError(
        f"Missing PDF: {pdf_file}"
    )

pdf_bytes = pdf_file.read_bytes()

pdf_b64 = base64.b64encode(
    pdf_bytes
).decode("utf-8")

authority = f"https://login.microsoftonline.com/{tenant_id}"

app = msal.ConfidentialClientApplication(
    client_id,
    authority=authority,
    client_credential=client_secret,
)

token = app.acquire_token_for_client(
    scopes=["https://graph.microsoft.com/.default"]
)

if "access_token" not in token:
    print("Authentication failed")
    print(token)
    raise RuntimeError(
        token.get(
            "error_description",
            "No access token returned"
        )
    )

access_token = token["access_token"]

endpoint = f"https://graph.microsoft.com/v1.0/users/{sender}/sendMail"

message = {
    "message": {
        "subject": f"Weekly Engineering Report - {week}",
        "body": {
            "contentType": "Text",
            "content": (
                f"Attached is the weekly engineering report "
                f"for {week}."
            ),
        },
        "toRecipients": [
            {
                "emailAddress": {
                    "address": recipient
                }
            }
        ],
        "attachments": [
            {
                "@odata.type": "#microsoft.graph.fileAttachment",
                "name": f"week-{week}.pdf",
                "contentType": "application/pdf",
                "contentBytes": pdf_b64,
            }
        ],
    },
    "saveToSentItems": True,

}

response = requests.post(
    endpoint,
    headers={
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json"
    },
    json=message
)

if response.status_code == 202:
    print(
        f"Email sent successfully "
        f"with attachment: week-{week}.pdf"
    )
else:
    print("Error sending mail")
    print(response.status_code)
    print(response.text)
