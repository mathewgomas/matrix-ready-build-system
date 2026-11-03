#!/usr/bin/env python3

import subprocess
from pathlib import Path
import csv
from datetime import datetime, UTC

git_log = subprocess.check_output(
    [
        "git",
        "log",
        "--since=7 days ago",
        "--date=short",
        "--pretty=format:- %h | %ad | %an | %s",
    ],
    text=True,
).strip()

ROOT = Path.home() / "projects"

def run_script(name):
    return subprocess.check_output(
        [str(ROOT / f"scripts/{name}")],
        text=True,
    ).strip()

METRICS_FILE = ROOT / "journals/metrics/weekly-metrics.csv"

with open(METRICS_FILE) as f:
    metrics = list(csv.DictReader(f))[-1]

commits = metrics["commits"]
files_changed = metrics["files_changed"]
coverage = metrics["coverage"]
todos = metrics["todos"]

categories = run_script("categorize-commits.sh")
chart = run_script("commit-chart.sh")
blockers = run_script("blockers.sh")
lessons = run_script("lessons-learned.sh")
contributors = run_script("contributors.sh")
todo_summary = run_script("todo-summary.sh")
next_week = run_script("next-week.sh")

summary = f"""
This week focused on automation, CI/CD reliability,
testing improvements, and code quality enhancements.

The repository recorded {commits} commits across
{files_changed} files with {coverage}% test coverage.
""".strip()

report = f"""# Weekly Journal

Generated: {datetime.now(UTC).strftime('%Y-%m-%d %H:%M UTC')}

## Weekly Metrics

- Commits: {commits}
- Files Changed: {files_changed}
- TODOs: {todos}
- Coverage: {coverage}%

## Executive Summary

{summary}

{categories}

## Commit Type Distribution

{chart}

## Metrics Trends

![Engineering Metrics](metrics-chart.png)

## Coverage Trend

![Coverage Trend](coverage-chart.png)

## TODO Summary

{todo_summary}

## Blockers

{blockers}

## Lessons Learned

{lessons}

## Top Contributors

{contributors}

## Next Week

{next_week}

## Git Activity

{git_log}

## Quality Status

- Format Check: {metrics['format']}
- Lint: {metrics['lint']}
- Build: {metrics['build']}
- Tests: {metrics['test']}
- E2E: {metrics['e2e']}
"""

week = metrics["week"]

output = ROOT / f"journals/weekly/week-{week}.md"

output.write_text(report)

print(f"Created {output}")


