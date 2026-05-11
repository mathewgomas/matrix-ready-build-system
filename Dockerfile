FROM node:22-slim

# ---- OCI image metadata (static) ----
LABEL org.opencontainers.image.title="matrix-ready-build-system"
LABEL org.opencontainers.image.description="Backend service for Matrix Ready Build System"
LABEL org.opencontainers.image.source="https://github.com/mathewgomas-alfred/matrix-ready-build-system"
LABEL org.opencontainers.image.licenses="MIT"

WORKDIR /app

ENV CI=true
ENV HUSKY=0

# Install production deps WITHOUT running prepare/postinstall
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

# Copy source
COPY . .

EXPOSE 3000
CMD ["node", "src/index.js"]
