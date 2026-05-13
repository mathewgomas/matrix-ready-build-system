# Security Policy

## npm audit notices

As of 2026-05-09, `npm audit` reports moderate severity vulnerabilities
originating from Prisma development tooling dependencies:

- `@prisma/dev`
- `@hono/node-server`

These packages are used **only in development** (Prisma CLI) and are **not**
part of the application’s production runtime.

The reported advisory involves middleware behavior in `@hono/node-server`
and does not affect this project’s Express-based production server.

Fixing this issue currently requires forcing a Prisma version change that
introduces breaking changes. For this reason, the decision has been made
to **defer automatic remediation** and instead upgrade Prisma normally when
a compatible fix is released upstream.

This decision will be revisited during regular dependency upgrades.
