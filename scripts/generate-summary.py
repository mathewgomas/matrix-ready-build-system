#!/usr/bin/env python3

import csv

with open("journals/metrics/weekly-metrics.csv") as f:
    row = list(csv.DictReader(f))[-1]

commits = row["commits"]
files_changed = row["files_changed"]
coverage = row["coverage"]

summary = f"""
This week focused on automation, CI/CD reliability, testing improvements,
and code quality enhancements. The repository recorded {commits} commits
across {files_changed} files. Current test coverage is {coverage}%.
"""

print(summary.strip())
