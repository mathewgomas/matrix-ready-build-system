#!/usr/bin/env python3

import os
import sys
import time
from datetime import datetime, UTC

import msal
import requests

alert_text = sys.argv[1]

timestamp = datetime.now(
    UTC
).strftime(
    "%Y-%m-%d %H:%M:%S UTC"
)

os.makedirs("logs", exist_ok=True)

with open(
    "logs/report-alerts.log",
    "a"
) as f:
    f.write(
        f"[{timestamp}] "
        f"ALERT: {alert_text}\n"
    )

tenant_id = os.environ["GRAPH_TENANT_ID"]
client_id = os.environ["GRAPH_CLIENT_ID"]
client_secret = os.environ["GRAPH_CLIENT_SECRET"]

sender = os.environ["REPORT_EMAIL"]
recipient = os.environ["REPORT_RECIPIENT"]
app = msal.ConfidentialClientApplication(
    client_id,
    authority=(
        f"https://login.microsoftonline.com/"
        f"{tenant_id}"
    ),
    client_credential=client_secret,
)

token = app.acquire_token_for_client(
    scopes=[
        "https://graph.microsoft.com/.default"
    ]
)

if "access_token" not in token:
    raise RuntimeError(
        token.get(
            "error_description",
            "Authentication failed"
        )
    )

access_token = token["access_token"]
graph_message = {
    "message": {
        "subject": "Weekly Report Failure",
        "body": {
            "contentType": "Text",
            "content": (
                f"Timestamp: {timestamp}\n\n"
                f"Alert:\n"
                f"{alert_text}"
            )
        },
        "toRecipients": [
            {
                "emailAddress": {
                    "address": recipient
                }
            }
        ]
    },

    "saveToSentItems": True
}
endpoint = (
    f"https://graph.microsoft.com/v1.0/"
    f"users/{sender}/sendMail"
)

print(f"Endpoint: {endpoint}")

response = None

for attempt in range(1, 4):
    try:
        print(
            f"Sending alert "
            f"(attempt {attempt}/3)"
        )

        response = requests.post(
            endpoint,
            headers={
                "Authorization":
                    f"Bearer {access_token}",
                "Content-Type":
                    "application/json",
            },
            json=graph_message,
            timeout=30,
        )

        break

    except requests.exceptions.RequestException as e:

        print(
            f"Attempt {attempt} failed: {e}"
        )

        if attempt == 3:

            with open(
                "logs/report-alerts.log",
                "a"
            ) as f:
                f.write(
                    f"[{timestamp}] "
                    f"ALERT EMAIL FAILED: {e}\n"
                )

            sys.exit(1)

        time.sleep(5)

if response.status_code == 202:
    with open(
        "logs/report-alerts.log",
        "a"
    ) as f:
        f.write(
            f"[{timestamp}] "
            f"ALERT SENT: "
            f"{alert_text}\n"
        )

    print(
        f"Alert email sent: "
        f"{alert_text}"
    )

else:
    with open(
        "logs/report-alerts.log",
        "a"
    ) as f:
        f.write(
            f"[{timestamp}] "
            f"GRAPH ERROR "
            f"{response.status_code}: "
            f"{response.text}\n"
        )

    raise RuntimeError(
        f"Graph alert failed: "
        f"{response.status_code}"
    )
