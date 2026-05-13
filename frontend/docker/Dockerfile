# =========================
# Base Stage
# =========================
FROM node:20-alpine AS base
WORKDIR /repo

RUN apk add --no-cache libc6-compat

# Non-root user (security + agent-safe)
RUN addgroup -S app && adduser -S app -G app
USER app

# =========================
# Dependencies Stage
# =========================
FROM base AS deps

COPY --chown=app:app package.json package-lock.json turbo.json nx.json ./
COPY --chown=app:app apps/*/package.json ./apps/
COPY --chown=app:app packages/*/package.json ./packages/

RUN npm ci

# =========================
# Builder Stage (Per-App)
# =========================
FROM base AS builder

ARG APP_NAME
ENV APP_NAME=${APP_NAME}

COPY --from=deps /repo/node_modules ./node_modules
COPY --chown=app:app . .

# Build only the requested app
RUN npx turbo run build --filter=${APP_NAME}

# =========================
# Production: Next.js / Node API
# =========================
FROM node:20-alpine AS prod

ARG APP_NAME
ENV NODE_ENV=production

WORKDIR /app

RUN addgroup -S app && adduser -S app -G app
USER app

COPY --from=builder /repo/apps/${APP_NAME}/.next ./.next
COPY --from=builder /repo/apps/${APP_NAME}/public ./public
COPY --from=builder /repo/apps/${APP_NAME}/package.json ./package.json
COPY --from=deps /repo/node_modules ./node_modules

EXPOSE 3000
CMD ["npm", "start"]

# =========================
# Production: Vite (Nginx)
# =========================
FROM nginx:alpine AS prod-vite

ARG APP_NAME

COPY --from=builder /repo/apps/${APP_NAME}/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]