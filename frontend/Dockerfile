# =========================
# Base
# =========================
FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat
RUN addgroup -S app && adduser -S app -G app
USER app

# =========================
# Dependencies
# =========================
FROM base AS deps
COPY --chown=app:app apps/web/package.json apps/web/package-lock.json ./
RUN npm ci

# =========================
# Dev
# =========================
FROM base AS dev
ENV NODE_ENV=development
COPY --from=deps /app/node_modules ./node_modules
COPY --chown=app:app apps/web/ .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host"]

# =========================
# Build
# =========================
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY --chown=app:app apps/web/ .
RUN npm run build

# =========================
# Prod (Nginx)
# =========================
FROM nginx:alpine AS prod
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

