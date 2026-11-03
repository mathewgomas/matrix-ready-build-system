#!/usr/bin/env python3

import sys
from datetime import datetime

message = sys.argv[1]

with open("logs/report-alerts.log", "a") as f:
    f.write(
        f"[{datetime.now()}] ERROR: {message}\n"
    )

print(f"ALERT: {message}")
