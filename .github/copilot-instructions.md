# Copilot Instructions

## Project Overview

This is a **fullstack monorepo** with workspaces managed at `/backend/project-root/`. Multiple services:
- **API (Node.js/TypeScript)**: Express server in `project-root/apps/api` with Prisma ORM, PostgreSQL
- **Gateway (FastAPI)**: Python gateway in `apps/gateway` for auth/RBAC routing  
- **Frontend (React)**: Built with Vite in `frontend/`, using React Router v7
- **RBAC Package**: Shared auth logic in `packages/rbac` used across services
- **Config Package**: Workspace config in `project-root/packages`

## Build, Test & Lint Commands

### Backend (Node.js/TypeScript + Prisma)
```bash
cd /backend/project-root/apps/api
npm install                   # Install dependencies (or npm ci for CI)
npm run dev                   # Start dev server with tsx (auto-reload)
npm run build                 # Build TypeScript to dist/
npm run start                 # Start production server
```

**Entry point**: `project-root/apps/api/src/index.ts` - Express app with Prisma client
**Database**: PostgreSQL via Prisma adapter (`@prisma/adapter-pg`)
**Type checking**: From root with shared TypeScript config

### Gateway (FastAPI/Python)
```bash
cd /backend/apps/gateway
# Within Python virtual environment (venv):
uvicorn main:app --reload     # Start FastAPI dev server with auto-reload
python3 -m pytest tests/      # Run tests (if pytest installed)
```

**Entry point**: `apps/gateway/main.py` - Includes auth routes and RBAC-protected endpoints
**Virtual env**: Gateway has its own `venv/` directory, activate before running
**Auth routes**: Registered from `routes/auth.py` with RBAC decorators

### Frontend (React + Vite)
```bash
cd /frontend
npm install                   # Install dependencies
npm run dev                   # Start dev server (Vite HMR)
npm run build                 # Build: TypeScript check + Vite bundle
npm run lint                  # Run ESLint checks
npm run preview               # Preview production bundle locally
```

**Configuration**: Vite with React 19 plugin, ESLint for linting

### Full Project Testing
```bash
# Python tests (requires pytest installation: pip install pytest)
python3 -m pytest tests/                # Runs tests in /tests directory
python3 -m pytest tests/test_auth_dependency.py -v  # Run specific test
```

**Note**: Tests are configured with `conftest.py` fixtures but pytest module is not yet installed in the environment.

## Architecture

### Layered Structure

1. **Authentication Layer** (`/apps/gateway`, `/packages/rbac`)
   - FastAPI gateway handles JWT validation, token refresh
   - RBAC (Role-Based Access Control) module in packages provides decorators for permission checks
   - Supports OpenID Connect (openid-client) and Azure MSAL for enterprise auth

2. **API Gateway Pattern**
   - `/apps/gateway/main.py` registers routers from `routes/` directory
   - Routes decorated with `@require_permissions()` for RBAC enforcement
   - Example: `GET /protected-resource` requires ADMIN_ACCESS permission

3. **Database Layer**
   - Prisma ORM in Node backend (`backend/prisma.config.ts`)
   - PostgreSQL via connection pool (`@prisma/adapter-pg`)
   - Python/Django can connect independently via `psycopg2-binary`

4. **Frontend**
   - React 18 + TypeScript via Vite
   - Monorepo managed with Nx (see `frontend/.nx/` cache)
   - Route-based code splitting with React Router v7

### Service Communication
- Gateway routes requests to appropriate auth/RBAC logic
- JWT tokens (via `jsonwebtoken` or `jose`) used for stateless auth
- CORS enabled (`cors` package in backend and `django-cors-headers` if Django)

## Key Conventions

### Commit Format (Conventional Commits)
Enforced by `commitlint.config.cjs`:
```
feat(auth): add OAuth support
fix(rbac): resolve permission check bug
docs(api): update gateway docs
```

**Valid scopes**: `auth`, `rbac`, `audits`, `core`, `backend`, `workflows`, `control-api`, `accounts`, `ci`, `build`, `release`, `docs`

### Code Organization

- **Backend Routes**: Express routes use controllers in `apps/gateway/routes/`
- **Security**: Auth middleware in `apps/gateway/security/` handles token validation
- **RBAC Decorators**: Use `@require_permissions()` (FastAPI) or Django equivalent from `packages/rbac/decorators_*`
- **Dependencies**: FastAPI `Depends()` used in `apps/gateway/dependencies.py` for injection

### Environment Configuration
- `.env` files for each service (backend, frontend, gateway)
- Use `dotenv` (Node) or `python-dotenv` (Python) to load variables
- Database URL: `DATABASE_URL` for Prisma PostgreSQL connection
- JWT secrets/keys configured via environment

### Test Fixtures
Python tests use pytest fixtures from `tests/conftest.py`:
- `app` fixture: FastAPI test app instance
- `client` fixture: TestClient for making requests
- Example: `tests/test_auth_dependency.py` tests auth middleware

### Release & CI/CD
- **Semantic Release**: Automatic versioning via `semantic-release` (Node)
- **Workflows** in `.github/workflows/`:
  - `ci.yml`: Builds on PR for Node/Docker
  - `backend.yml`: Runs tests and checks
  - `release.yml`: Publishes releases to GitHub
- Commit history preserved for traceability (see `CONTRIBUTING.md`)

### Docker
- Each service has a Dockerfile
- Backend uses Python 3.12 with gunicorn (if Django) or Node (if Express)
- `entrypoint.sh` handles PostgreSQL startup and Django migrations

## File Navigation

| Purpose | Path |
|---------|------|
| API server entry | `backend/project-root/apps/api/src/index.ts` |
| FastAPI gateway entry | `backend/apps/gateway/main.py` |
| RBAC logic | `backend/packages/rbac/` |
| Frontend apps | `frontend/` |
| Prisma schema | `backend/project-root/apps/api/prisma/schema.prisma` |
| Tests (Python) | `backend/tests/` with `conftest.py` |
| GitHub workflows | `.github/workflows/` |
| Root config files | `commitlint.config.cjs`, `release.config.js` |
| Workspace config | `backend/project-root/turbo.json`, `package.json` |

## Important Notes

- **Monorepo workspaces**: Main workspace is `backend/project-root/` with apps in `apps/` subdirs. Use workspace-aware commands from project roots.
- **Multiple languages**: Node.js (API), Python (Gateway), React (Frontend) - each with own dependency management
- **Gateway virtual environment**: FastAPI gateway at `/backend/apps/gateway` has isolated `venv/` - activate it before running uvicorn
- **Prisma in workspace**: Located in `backend/project-root/apps/api/prisma/` - run migrations from that directory
- **Auth is mandatory**: Most routes require valid JWT via `Depends(get_current_user)` (FastAPI) or Express middleware
- **RBAC decorators**: Use `@require_permissions()` or `require_admin()` from packages/rbac on protected routes
- **TypeScript**: Root `project-root/` handles type checking for all apps in workspace
