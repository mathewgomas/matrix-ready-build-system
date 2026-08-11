# AI Agent Guidance

## Repository scope

- This is a pnpm `11.1.2` monorepo. The active workspace packages are only `apps/*`; treat `frontend/`, `fullstack-monorepo-app/`, `vite-react-app/`, and root `src/` as non-workspace directories unless a task explicitly targets them.
- Use the manifests, CI workflows, Compose files, and source entry points as the authoritative project documentation. The root `README.md` is currently empty; see [`docs/development-workflow.md`](docs/development-workflow.md) for the existing start-of-day workflow.

## Architecture

- `apps/api`: ESM Express API with mixed JavaScript/TypeScript, PostgreSQL, Prisma, JWT auth, and route/controller/middleware separation. Entry point: `apps/api/src/server.js`; default port: `4000`.
- `apps/web`: Next.js App Router with strict TypeScript and React. Pages live in `apps/web/app`; shared UI in `apps/web/components`; API/state helpers are in `apps/web/lib`. Default port: `3000`.
- `apps/health-monitor`: independent strict TypeScript Fastify/Prometheus service using direct PostgreSQL access, not Prisma. Entry point: `apps/health-monitor/src/index.ts`; default port: `3001`.
- Database schema and migrations are shared at `prisma/schema.prisma` and `prisma/migrations/`. The health monitor's `health_metrics` table is separate from the Prisma schema and must be considered independently.

## Development commands

Run the narrowest relevant check first, then expand as needed:

- Install: `pnpm install`
- Development: `pnpm dev` (web + API), `pnpm dev:web`, `pnpm dev:api`
- Build: `pnpm build`, or `pnpm build:web` / `pnpm build:api`
- Lint: `pnpm lint`, or `pnpm --filter <package> lint`
- Unit tests: `pnpm test`, `pnpm test:api`, or `pnpm --filter health-monitor test`
- Formatting: `pnpm format:check`; use the repository Prettier configuration for fixes
- Full quality gate: `pnpm quality`; full validation including role-based E2E: `pnpm validate`
- Browser E2E: `pnpm test:e2e`; auth-role E2E: `pnpm test:e2e:roles`
- Prisma: `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:deploy`, `pnpm db:seed`

Before database-dependent or E2E work, run `pnpm check:env` and confirm the required services and test environment are available. Prefer the complete CI workflow at [`.github/workflows/ci.yml`](.github/workflows/ci.yml) when local and CI behavior differ.

## Conventions

- Follow `.prettierrc`: two spaces, single quotes, semicolons, trailing commas where valid, 100-character print width, and LF endings.
- Preserve ESM syntax in the API and health monitor. Do not assume API JavaScript is strictly typechecked (`allowJs` is enabled and `checkJs` is disabled).
- Keep web code strict TypeScript and use the existing `@/*` alias where appropriate.
- Preserve API route/controller/middleware boundaries and add tests beside the corresponding package tests.
- Use Prisma commands for schema/migration changes; do not casually rewrite generated migration history.
- Do not commit generated output such as coverage, Playwright reports/results, `.turbo`, `.pnpm-store`, or temporary report directories.

## Safety and known pitfalls

- Treat every `.env*` file as sensitive. Never print, copy, or commit secrets. Required baseline API variables include `DATABASE_URL` and `JWT_SECRET`; use `.env.example` and `scripts/validate-env.sh` as references.
- Database readiness is required for normal API startup and E2E tests. The API uses PostgreSQL and retries initialization; the health monitor has its own direct-SQL table requirements.
- Web API routing has two sources of truth: `apps/web/next.config.ts` rewrites to `localhost:4000`, while `apps/web/lib/api.ts` contains environment/network-specific API configuration. Check both before changing browser/API communication.
- Authentication paths and token transport are duplicated across the API (including direct server registration routes and `/api/auth/*` routes) and use both cookies and bearer tokens. Preserve compatibility when modifying auth.
- Check the relevant workflow and package script before relying on service-specific tests, especially when adding or changing test configuration.
