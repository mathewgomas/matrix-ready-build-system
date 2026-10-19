# Dashboard API & Schema Contracts

This document formalizes the API endpoints, DTOs, and schemas required for QualityOps dashboards (Executive, Quality Center, and Releases).

## 1. Endpoints Overview

| Method | Path                                | Target Hook / View      | Description                                     |
| :----- | :---------------------------------- | :---------------------- | :---------------------------------------------- |
| `GET`  | `/api/executive/telemetry`          | `useExecutiveTelemetry` | EQI scores, SLO burn-down, anomaly predictions  |
| `GET`  | `/api/quality/telemetry`            | `useQualityCenter`      | Incident MTTA/MTTD/MTTR, defect escape rates    |
| `POST` | `/api/quality/incidents/:id/status` | `useQualityCenter`      | Update incident resolution state                |
| `POST` | `/api/quality/defects`              | `useQualityCenter`      | Log a new defect or regression                  |
| `GET`  | `/api/metrics/releases`             | `/dashboard/releases`   | Deployment frequency, lead time, rollback rates |

## 2. DTO Specifications

### 2.1 Executive Telemetry

- EQI overall score & pillars (availability, performance, releaseSafety, operationalRemediation, aiReliability).
- SLO status (targetSla, currentAttainment, totalBudgetMinutes, budgetRemainingMinutes, burnRateFactor, burnState).
- Predictions (anomalyRiskIndex, driftForecast, proactiveInsights).

### 2.2 Quality Center

- High-level metrics (MTTD, MTTA, MTTR, defectEscapeRate, bugReopenRate, counts).
- Incidents list (SEV levels, status transitions, timestamps).
- Defects list (priority, type, prod escapes, reopen counts).
