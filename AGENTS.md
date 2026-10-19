# AGENTS.md

This document describes the repository as evidenced by its root `package.json` scripts/dependencies, `pnpm-workspace.yaml`, `turbo.json`, `apps/web/package.json`, `apps/api/package.json`, `playwright.config.ts`, `prisma/schema.prisma`, and the GitHub Actions workflows in `.github/workflows/`. Anything not directly observable in those files is flagged as unverified rather than assumed.

## Repository Scope

A pnpm/Turborepo monorepo containing:

- `apps/api` — Express backend (TypeScript, ESM `"type": "module"`)
- `apps/web` — Next.js frontend
- `packages/*` — internal shared packages consumed via `workspace:*` protocol: `@repo/api-client`, `@repo/database`, `@repo/observability`, `@repo/schemas` (referenced as dependencies in root/`apps/api`/`apps/web` `package.json`; their own `package.json` contents were not provided, so their internals are not documented here)

The app integrates Razorpay (payments — `razorpay` in root dependencies), JWT-based auth (`jsonwebtoken`, `bcryptjs`), and exposes a `QualityMetric` / `SystemMetric` / `UserMetric` / `AIMetric` / `BillingMetric` / `ReleaseMetric` data model suggesting an internal analytics/quality-metrics dashboard alongside the core product.

## Architecture Overview

- **API** (`apps/api`): Express, entrypoint `src/index.ts` (run via `tsx` in dev, compiled with `tsc` for prod, started via `node dist/index.js`). Uses `helmet`, `express-rate-limit`, `cors`, `cookie-parser`, `jsonwebtoken`, `bcryptjs`, `zod` for validation, `prom-client` for metrics, and OpenTelemetry packages (`@opentelemetry/api`, `auto-instrumentations-node`, `sdk-node`, `resources`, `semantic-conventions`) for observability/tracing.
- **Web** (`apps/web`): Next.js 16 app, React 19, `zustand` for state, `recharts` for charts, `tailwindcss`, `sonner` for toasts, `react-router-dom` alongside Next's own routing (both are declared dependencies — see Known Pitfalls).
- **Database**: Prisma ORM with a PostgreSQL datasource. `@prisma/adapter-pg` is a root dependency, indicating the driver-adapter pattern is used for Postgres connectivity (Prisma 7).
- **Shared packages**: Business logic/types are factored into `@repo/api-client`, `@repo/database`, `@repo/observability`, `@repo/schemas`, consumed by both `apps/api` and `apps/web` via workspace links.

## Workspace Structure

Per `pnpm-workspace.yaml`:

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

Other workspace-level settings present in `pnpm-workspace.yaml`:

- `confirmModulesPurge: false`
- `allowBuilds` (permits build/postinstall scripts) for: `@prisma/client`, `@prisma/engines`, `bcrypt`, `esbuild`, `prisma`, `protobufjs`, `sharp`, `unrs-resolver`
- `minimumReleaseAgeExclude`: `postcss@8.5.10`, `form-data@4.0.6`
- `overrides`: pins on `qs`, `@typescript-eslint/visitor-keys`, `@typescript-eslint/parser`, `typescript-eslint`, `postcss`, `deepmerge-ts`, `mysql2`

Root `package.json` also declares its own `pnpm.overrides` block (OpenTelemetry packages, `next`, `uuid`) — two separate override mechanisms are in play (see Known Pitfalls).

A root-level `prisma/schema.prisma` exists (contents below). CI workflows also invoke `pnpm --filter @repo/database exec prisma …` with a schema path of `./prisma/schema.prisma` relative to that package — implying `packages/database` may have its own `prisma/` directory distinct from the root one (unverified — only the root schema's contents were provided).

## Development Commands

From root `package.json`:

- `pnpm dev` — runs API and web concurrently (`concurrently`, labeled `[API]`/`[WEB]`)
- `pnpm dev:api` — `pnpm tsx apps/api/src/index.ts`
- `pnpm dev:web` — `pnpm --filter web dev` (Next dev server, webpack mode, port 3001, bound to `0.0.0.0`, per `apps/web/package.json`: `next dev --webpack -p 3001 -H 0.0.0.0`)
- `pnpm dev:safe` — runs `ops:backup`, `ops:heal:ports`, `ops:heal:env`, then `dev`
- `pnpm bootstrap` — `setup:db` → `pnpm install` → `setup:prisma` script → `build`
- `pnpm env:setup` / `pnpm setup:env` — both run `scripts/setup-env.sh`
- `pnpm docker:dev` — runs env setup, then `docker compose -f compose.yml -f compose.dev.yml up -d`
- `pnpm health` — `curl -fsS http://localhost:4000/health` (API health check)
- `pnpm clean:dev` — `scripts/clean-dev.sh`
- `pnpm check:env` — `scripts/validate-env.sh`

Database-related dev commands:

- `pnpm setup:db` — `scripts/setup-db.sh`
- `pnpm db:generate` — Prisma generate from `apps/api`, schema at `../../prisma/schema.prisma` (root)
- `pnpm db:migrate` — Prisma migrate dev, same schema path
- `pnpm db:pull` / `pnpm db:push` — run via `@repo/database` package's own Prisma
- `pnpm db:deploy` — `prisma db push --schema=./prisma/schema.prisma --accept-data-loss` (run from root, so root schema)
- `pnpm db:seed` — `node ./prisma/seed.js`
- `pnpm db:studio` — Prisma Studio via `apps/api`'s Prisma
- `pnpm db:backup-schema` / `db:pull:safe` / `db:push:safe` — back up `prisma/schema.prisma` into `.recovery/prisma/` before pull/push

Ops/recovery scripts (all `bash scripts/recovery/*.sh` or `scripts/*.sh` — internals not reviewed):

- `pnpm ops:backup`, `ops:heal:ports`, `ops:heal:env`, `ops:heal:schema`, `ops:heal:all`, `ops:restore`

Reporting/journal scripts (internals not reviewed):

- `pnpm journal:daily`, `journal:weekly`, `plan:week`, `metrics:weekly`, `metrics:test`, `metrics:run`

## Build Commands

- `pnpm build` — `turbo run build` (root)
- `pnpm build:web` — `pnpm --filter web build` → `next build`
- `pnpm build:api` — `pnpm --filter api build` → `tsc`
- `pnpm ci:prepare` — `rm -rf apps/web/.next .turbo` (clears build caches before CI build)

`turbo.json` defines **only one task**:

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": []
    }
  }
}
```

No `lint`, `test`, `dev`, or cache/output configuration is defined in `turbo.json` — those tasks are orchestrated directly via root `pnpm` scripts (`pnpm -r run test`, `pnpm --filter web lint`, etc.), not through Turbo's task graph.

## Test Commands

Unit/integration (Vitest, per-package):

- `pnpm test` — `pnpm -r run test` (runs `test` in every workspace package that defines one)
- `pnpm test:api` — `pnpm --filter api test` → `vitest run` (apps/api)
- `pnpm test:web` — `pnpm --filter web test`
- `pnpm test:health` — `pnpm --filter health-monitor test` (implies a `health-monitor` workspace package not otherwise documented here)

End-to-end (Playwright):

- `pnpm test:e2e` — kills anything on port 3001, clears `apps/web/.next/dev`, then `playwright test --project=free --project=pro`
- `pnpm auth:free` / `pnpm auth:pro` — run the `setup-free` / `setup-pro` Playwright projects to (re)generate stored auth state
- `pnpm auth:refresh` — both of the above
- `pnpm test:e2e:roles` — refreshes auth state, then runs the `free` and `pro` projects
- `pnpm test:all` — `pnpm -r run test && playwright test` (all projects, no filtering)

Combined gates:

- `pnpm quality` — `check:shell` → `check:package` → `metrics:run` → `format:check` → `lint` → `build`
- `pnpm quality:full` — `quality` → `test`
- `pnpm validate` — `quality:full` → `test:e2e:roles`
- `pnpm check:all` — HTML-artifact check → `format:check` → `lint` → `typecheck` → `pnpm -r run test` (note: this script's `pnpmtypecheck` token has no space before it in the source — see Known Pitfalls)

### Playwright configuration (`playwright.config.ts`)

- `workers: 1` (serial execution)
- `baseURL: http://localhost:3001`
- Global timeout 60s; expect timeout 10s; action timeout 15s; navigation timeout 45s; `waitUntil: 'domcontentloaded'`
- `trace: 'on-first-retry'`, `headless: true`
- Loads `.env.e2e` first, falls back to `.env`; `DATABASE_URL` defaults to `postgresql://postgres:postgres@localhost:5432/matrix_zqsq?schema=public` if unset
- Two `webServer` entries, both required to be healthy before tests run:
  - API: `pnpm --filter api dev`, readiness URL `http://127.0.0.1:4000/health`, 120s timeout
  - Web: `pnpm --filter web dev`, readiness URL `http://127.0.0.1:3001/login`, 120s timeout
  - Both reuse an existing server unless `CI` is set
- Projects: `setup-free` and `setup-pro` (match `free.setup.ts` / `pro.setup.ts`) produce storage state; `free` and `pro` projects depend on their respective setup project and load `playwright/.auth/free.json` / `playwright/.auth/pro.json` as `storageState`, using Desktop Chrome.

## Coding Conventions

- **Formatting**: Prettier (`prettier --check .` in CI, `format:check` script). `lint-staged` runs `prettier --write` on `*.{js,jsx,ts,tsx}` and `*.{json,md,yml,yaml}` at commit time via Husky (`"prepare": "husky"`).
- **Linting**: ESLint, run per-app — `pnpm --filter web lint` (`eslint` via `eslint-config-next`) and `pnpm --filter api lint` (`eslint .`, with `typescript-eslint`). Root `pnpm lint` runs both.
- **Type checking**: `apps/web` and `apps/api` are checked independently — `tsc -p apps/web --noEmit` and `tsc -p apps/api --noEmit` — combined via `pnpm typecheck`.
- **Module system**: `apps/api` is ESM (`"type": "module"`); `apps/web` follows Next.js conventions.
- **Validation**: `zod` is used in both root and `apps/api` dependencies for schema validation.

## Deployment Notes

No deployment platform config files (e.g. `vercel.json`, `render.yaml`) were provided, so deployment targets are not verified from these files alone. What the workflows/scripts do confirm:

- `compose.yml` and `compose.dev.yml` exist and are used for local Docker dev (`pnpm docker:dev`).
- `pnpm start` runs `pnpm --filter web start` (Next.js production server) from the root — no root-level start script for the API was shown other than `apps/api`'s own `start` (`node dist/index.js`).
- Two release-related workflows exist: `Release Please` (triggered on push to `main`, uses `googleapis/release-please-action@v4`) and a tag-triggered `Release` workflow that creates a GitHub Release via `softprops/action-gh-release@v2` on `v*` tags.
- A `Weekly Metrics` workflow runs on a schedule (Mondays 6am UTC) or manually, executes `scripts/collect-metrics.sh` against the real `DATABASE_URL` secret, and **commits and pushes directly to `main`** (journal/CSV updates) using a `github-actions[bot]` identity — this bypasses PR review for that path.
- A `Quality & CI Metrics Ingestion` workflow POSTs build/lint/e2e pass status and a hardcoded `coverage: 85.0` value to `$API_URL/api/quality/ingest` (defaulting `API_URL` to `https://matrix-db.onrender.com` if the secret isn't set), authenticated with a `CI_INGEST_API_TOKEN` secret — this implies a deployed API at that Render URL.
- A `Keep Supabase Alive` workflow runs twice weekly, inserting a row into a Supabase `keep_alive` table via `SUPABASE_URL`/`SUPABASE_ANON_KEY` secrets — this suggests a separate/legacy Supabase project exists alongside the Postgres instance used elsewhere in CI; its current relevance to production is not verifiable from these files alone.

## Security Guidance

- **Password hashing**: `bcryptjs` (both root and `apps/api`).
- **Auth tokens**: `jsonwebtoken` (JWT) in both root and `apps/api`; `apps/api` also uses `cookie-parser`, implying JWTs or session identifiers are read from cookies server-side.
- **HTTP hardening**: `helmet` is an `apps/api`-only dependency — security headers are applied at the API layer, not in `apps/web`.
- **Rate limiting**: `express-rate-limit` is an `apps/api`-only dependency.
- **CORS**: `cors` is a dependency of both root and `apps/api`.
- **Secrets in CI**: `DATABASE_URL`, `JWT_SECRET`, `CI_INGEST_API_TOKEN`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` are referenced as GitHub Actions secrets across workflows. Several workflows (`Playwright Tests`) instead write **hardcoded, non-secret** test credentials (`JWT_SECRET=ci_test_secret`, `E2E_FREE_PASSWORD=123456`, `E2E_PRO_PASSWORD=123456`) directly into `.env` files during the job — these are CI-only placeholder values, not production secrets, but confirm the env-file-based config pattern the app expects (`DATABASE_URL`, `JWT_SECRET`, plus per-package `.env`/`.env.local` in `apps/api`, `apps/web`, `packages/database`).
- **DB credentials in CI**: multiple workflows spin up a `postgres` service container with hardcoded `POSTGRES_USER`/`POSTGRES_PASSWORD` (`postgres`/`postgres` in most workflows, `myapp_user`/`ci_password` in `Playwright Tests`) — CI-only, but worth confirming these never leak into a shared/staging database URL.
- **`db:deploy` and CI schema pushes use `prisma db push --accept-data-loss`** — this is destructive by design (no migration history) and should not be pointed at a database with data you need to keep.

## Known Pitfalls

Version/config mismatches verified directly from the two `package.json` files and `pnpm-workspace.yaml`:

- **Express major-version mismatch**: root `dependencies.express` is `^5.2.1`, but `apps/api/package.json` pins `express` at `^4.19.2`. Express 4 and 5 have breaking changes (routing, error handling); confirm which version actually resolves/is used by the API.
- **Zod major-version mismatch**: root has `zod` `^4.4.3`; `apps/api` has `zod` `^3.23.8`. Zod 3→4 changed its API surface — schemas shared across the two are not guaranteed compatible.
- **ESLint major-version mismatch**: root `eslint` `^9.39.5` vs `apps/api` `eslint` `^8.57.0` (ESLint 9 uses flat config by default; 8 does not).
- **TypeScript version drift across three packages**: root `^6.0.3`, `apps/api` `^5.9.3`, `apps/web` `^5.7.0`.
- **Dotenv version mismatch**: root `dotenv` `^17.4.2` vs `apps/api` `dotenv` `^16.4.5`.
- **Two separate override mechanisms**: root `package.json` has a `"pnpm": { "overrides": {...} }` block, and `pnpm-workspace.yaml` also has its own top-level `overrides:` block. Both are honored by pnpm but maintaining dependency pins in two places risks drift/conflicts.
- **`apps/web` depends on both `react-router-dom` and Next.js's own router** — confirm which is actually used where, since mixing routers in one Next app is a common source of bugs.
- **Two razorpay/DB-driver oddities**: `razorpay` is a root-level dependency but does not appear in `apps/api/package.json`'s dependencies — confirm where payment logic actually lives (possibly a `packages/*` package not reviewed here).
- **Likely duplicate Prisma schema locations**: the root `prisma/schema.prisma` was confirmed by direct `cat`, but CI workflows run `prisma db push`/`generate` scoped to `@repo/database` with a schema path relative to that package (`./prisma/schema.prisma`), suggesting `packages/database/prisma/schema.prisma` may also exist. If so, keeping both in sync is a real risk; this should be confirmed directly rather than assumed.
- **`prisma/schema.prisma`'s `datasource db` block has no `url` field shown** — combined with `@prisma/adapter-pg` as a dependency, this is consistent with Prisma 7's driver-adapter pattern (URL supplied programmatically via the adapter, not via the schema file), but this should be confirmed against the actual Prisma client instantiation code.
- **Inconsistent Node.js versions across workflows**: `CI Suite` and `Quality Gate` use Node 20; `Quality Metrics`, `PR Validation`, `Playwright Tests`, and `Weekly Metrics` use Node 22.
- **Inconsistent pnpm setup across workflows**: some use `pnpm/action-setup@v4` with no pinned version, some pin `pnpm/action-setup@v3` with `version: 9`, and `Playwright Tests`/`PR Validation` instead use `corepack enable` directly — three different mechanisms for the same purpose.
- **Multiple overlapping CI workflows** (`CI Suite`, `Quality Gate`, `PR Validation`, `Quality Metrics`) all run some combination of lint/typecheck/test on push/PR to `main`/`master`, with differing Node versions and setup steps — this duplicates CI time and creates multiple sources of truth for "did CI pass."
- **`check:all` script**: `"bash scripts/check-html-artifacts.sh && pnpm format:check && pnpm lint && pnpmtypecheck && pnpm -r run test"` — `pnpmtypecheck` appears without a space in the provided source, which would fail as an unknown command if run verbatim; verify this isn't a copy/paste artifact before relying on `pnpm check:all`.
- **`pnpm test:health` filters on a `health-monitor` package** that isn't otherwise referenced in the files reviewed here (not listed among the `@repo/*` workspace deps) — confirm it exists under `apps/*` or `packages/*`.
- **Playwright `workers: 1`** means the full E2E suite runs serially — factor this into CI timeout expectations (the `Playwright Tests` workflow sets a 60-minute job timeout).
- **Two auth mechanisms implied by dependencies** (`cookie-parser` on the API plus JWT generation) — confirm token storage/consistency between server-set cookies and any client-side storage, since this is a common source of auth-state bugs in split frontend/backend apps.

---

_Coverage note: `packages/*` (`@repo/api-client`, `@repo/database`, `@repo/observability`, `@repo/schemas`) `package.json` files, application source under `apps/api/src` and `apps/web`, the `scripts/*.sh` files, `.env.example`, and `compose*.yml` were not provided and are therefore not documented above beyond what other files reveal about them. If you want those sections filled in accurately, paste those files' contents as well._
