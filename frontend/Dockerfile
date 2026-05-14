# =========================
# Base image
# =========================
FROM node:22-alpine AS base
WORKDIR /app

# Install needed system libs
RUN apk add --no-cache libc6-compat

# Create non-root user
RUN addgroup -S app && adduser -S app -G app

# Fix permissions
RUN chown -R app:app /app

USER app

# =========================
# Dependencies
# =========================
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# =========================
# Build
# =========================
FROM base AS builder

COPY --from=deps --chown=app:app /app/node_modules ./node_modules
COPY --chown=app:app . .

RUN npm run build

RUN npm run build

# =========================
# Production (Nginx)
# =========================
FROM nginx:alpine AS prod

# Copy built files
COPY --from=builder /app/dist /usr/share/nginx/html

# ✅ Fix for SPA routing (VERY IMPORTANT)
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
