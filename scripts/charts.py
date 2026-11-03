#!/usr/bin/env python3

import csv
import matplotlib.pyplot as plt

weeks = []
commits = []
todos = []
coverage = []

with open("journals/metrics/weekly-metrics.csv") as f:
    reader = csv.DictReader(f)

    for row in reader:
        weeks.append(row["week"])
        commits.append(int(row["commits"]))
        todos.append(int(row["todos"]))
        coverage.append(float(row["coverage"]))

# Metrics chart

plt.figure(figsize=(10, 5))

plt.plot(
    weeks,
    commits,
    marker="o",
    label="Commits"
)

plt.plot(
    weeks,
    todos,
    marker="o",
    label="TODOs"
)

plt.title("Engineering Metrics")
plt.xlabel("Week")
plt.ylabel("Count")
plt.legend()
plt.tight_layout()

plt.savefig(
    "journals/weekly/metrics-chart.png"
)

plt.close()

# Coverage chart

plt.figure(figsize=(10, 5))

plt.plot(
    weeks,
    coverage,
    marker="o",
    color="green",
    linewidth=2
)

plt.title("Coverage Trend")
plt.xlabel("Week")
plt.ylabel("Coverage %")

plt.grid(True)
plt.tight_layout()

plt.savefig(
    "journals/weekly/coverage-chart.png"
)

plt.close()

print("Chart saved: journals/weekly/metrics-chart.png")
print("Chart saved: journals/weekly/coverage-chart.png")
