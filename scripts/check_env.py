#!/usr/bin/env python3

import os

required = [
    "GRAPH_TENANT_ID",
    "GRAPH_CLIENT_ID",
    "GRAPH_CLIENT_SECRET",
    "REPORT_EMAIL",
    "REPORT_RECIPIENT",
]

missing = [
    k for k in required
    if not os.getenv(k)
]

if missing:
    raise RuntimeError(
        f"Missing variables: {missing}"
    )

print("Environment OK")
