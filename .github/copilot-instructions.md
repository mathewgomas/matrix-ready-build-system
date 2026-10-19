# Copilot Instructions

This document guides GitHub Copilot sessions in this pnpm monorepo. For detailed context including AI agent guidance, see [`AGENTS.md`](../AGENTS.md).

## Repository Structure

- **Active workspace packages:** `apps/*` only
  - `apps/api` — Express API (ESM, mixed JS/TS, port 4000)
  - `apps/web` — Next.js frontend (strict TS, port 3000)
  - `apps/health-monitor` — Fastify monitoring service (strict TS, port 3001)
- **Legacy directories** (not in workspace): `frontend/`, `fullstack-monorepo-app/`, `vite-react-app/`, root `src/`
- **Shared:** `prisma/` (schema, migrations), `packages/*` (workspace dependencies)

## Quick Commands

### Development

- Start all services: `pnpm dev` (runs web + API concurrently)
- Start web only: `pnpm dev:web`
- Start API only: `pnpm dev:api`
- Health check: `curl -fsS http://localhost:4000/health`

### Testing

- **All tests:** `pnpm test` (runs across all packages)
- **API unit tests:** `pnpm test:api`
- **Web unit tests:** `pnpm test:web`
- **Health-monitor tests:** `pnpm --filter health-monitor test`
- **Browser E2E:** `pnpm test:e2e` (Playwright)
- **E2E with auth roles:** `pnpm test:e2e:roles` (requires auth setup)

### Quality Gate

- Format check: `pnpm format:check` (Prettier)
- Lint: `pnpm lint` (API + Web)
- Build: `pnpm build` (all packages via Turbo)
- Full quality gate: `pnpm quality` (check:shell → check:package → metrics → format → lint → build)

- Full validation: `pnpm validate` (quality + E2E role tests)

### Database

- Verify env: `pnpm check:env` (required before DB operations)
- Generate Prisma: `pnpm db:generate`
- Run migration: `pnpm db:migrate`
- Push schema: `pnpm db:deploy` (accepts data loss)
- Seed: `pnpm db:seed`

## Architecture Specifics

### API (`apps/api`)

- **Entry:** `apps/api/src/server.js` (CommonJS-like entry, actual code is ESM)
- **Structure:** Routes → Controllers → Services (Prisma queries)
- **Auth:** JWT in Bearer tokens + cookies; dual registration paths

- **Database:** PostgreSQL via Prisma ORM (shared schema in `prisma/schema.prisma`)
- **Type checking:** `allowJs` enabled, `checkJs` disabled (not strict)
- **Port:** 4000

### Web (`apps/web`)

- **Entry:** Next.js App Router in `apps/web/app/`
- **Structure:** Pages → Components (`apps/web/components/`) → State/API (`apps/web/lib/`)

- **API communication:** Next.config.ts rewrites `/api/*` to `localhost:4000` + `apps/web/lib/api.ts` for network config
- **Type checking:** Strict TypeScript
- **Alias:** Use `@/*` for imports (e.g., `@/components/Button`)
- **Port:** 3000

### Health Monitor (`apps/health-monitor`)

- **Entry:** `apps/health-monitor/src/index.ts`
- **Stack:** Fastify + Prometheus metrics + cron jobs
- **Database:** Direct PostgreSQL (not Prisma); separate `health_metrics` table
- **Type checking:** Strict TypeScript
- **Port:** 3001

## Code Style & Formatting

- **Formatter:** Prettier (`.prettierrc`)
  - 2 spaces, single quotes, semicolons, trailing commas, 100-char line width, LF endings
- **Fix formatting:** `pnpm fix` or `prettier --write .`
- **Lint:** ESLint (API + Web)
  - Run per-package: `pnpm --filter <name> lint`

## Key Conventions

1. **ESM in API & Health Monitor:** Preserve ESM syntax (`import`/`export`); do not convert to CommonJS
2. **Strict TS in Web & Health Monitor:** Maintain type safety; avoid `any`
3. **API organization:** Keep route/controller/middleware boundaries; add tests alongside the package

4. **Prisma changes:** Use Prisma CLI (`pnpm db:migrate`, `pnpm db:generate`); don't manually rewrite migrations
5. **Workspace dependencies:** Reference as `workspace:*` in package.json (pnpm workspaces)
6. **Aliased imports:** Web uses `@/*` imports; expand to full paths if copying code to other packages

## Critical Safety Notes

⚠️ **Environment files**

- Treat `.env*` as sensitive; never commit or print
- Required: `DATABASE_URL`, `JWT_SECRET`

- Reference: `.env.example`, `scripts/validate-env.sh`

⚠️ **Authentication**

- JWT + Bearer token + cookie dual transport

- Server registration routes at `/api/auth/*` AND direct API routes
- When modifying auth, check both web API config AND API routes for consistency

⚠️ **Database**

- PostgreSQL must be running before API startup (retries but will stall)
- E2E tests require ready database
- Health-monitor uses direct SQL for `health_metrics` (not Prisma-managed)

⚠️ **API routing duality**

- Web next.config.ts rewrites requests to `localhost:4000`
- `apps/web/lib/api.ts` sets actual API base URL (check for env overrides)

- If changing web-to-API communication, update BOTH files

⚠️ **Generated files & artifacts**

- Do not commit: `.turbo/`, `.pnpm-store/`, coverage reports, Playwright results, `.next/`
- Clean with `pnpm dev:clean`, `bash scripts/clean-dev.sh`, or `pnpm ci:prepare`

## CI/CD Reference

See `.github/workflows/ci.yml` for the authoritative test/build sequence. Prefer CI results over local tests when behavior differs.

Key workflows:

- `ci.yml` — Main quality gate (format → lint → build → test)
- `quality-metrics.yml` — Weekly metrics collection
- `playwright.yml` — E2E test automation
