# Baseline Migration Audit

## Summary

- **Baseline commit:** `c72101a` (`chore(database): establish prisma baseline migration`)
- **Root cause:** `00000000000000_baseline` captured a 33-table snapshot of the evolved schema without retiring pre-baseline migrations whose tables, columns, and indexes were already included in the snapshot. On a fresh database, Prisma executes `00000000000000_baseline` first and then collides (`P3018`) when re-running overlapping historical migrations.

## Migration Disposition Matrix

| Migration                                   | Action     | Reason                                                                                                         |
| :------------------------------------------ | :--------- | :------------------------------------------------------------------------------------------------------------- |
| `00000000000000_baseline`                   | **Keep**   | Core 33-table baseline snapshot (`User`, `Payment`, `QualityMetric`, `GovernancePolicy`, `RefreshToken`, etc.) |
| `0_init`                                    | **Retire** | Superseded by `00000000000000_baseline`                                                                        |
| `20260726125450_add_quality_metric_model`   | **Retire** | `CREATE TABLE "QualityMetric"` already present in `00000000000000_baseline`                                    |
| `20260726143726_make_week_unique`           | **Retire** | `"buildStatus"` column and `QualityMetric_week_key` unique index already present in `00000000000000_baseline`  |
| `20260917_add_quality_ops_rollups`          | **Keep**   | Introduces `system_metric_snapshots`, `ai_metric_aggregations`, and `security_metric_aggregations`             |
| `20260919060505_add_rbac_roles_permissions` | **Keep**   | Introduces `Role`, `Permission`, `RolePermission`, `UserRole`, and `RefreshToken.familyId`                     |
| `20260922220803_policy_workflow_engine`     | **Keep**   | Introduces `PolicyStatus`, `PolicyRevision`, `PolicyApproval`, and `GovernancePolicy.createdBy`                |
| `20260922223323_policy_review_sla`          | **Keep**   | Introduces `ApprovalStage`, `ApprovalStatus`, and `PolicyApproval.assignedToId`                                |

## Verification

Verified against a fresh PostgreSQL database (`matrix_zqsq`) using `pnpm --filter database exec prisma migrate deploy` and `prisma migrate diff` against `packages/database/prisma/schema.prisma`.
