FROM node:20-bookworm-slim

# Install system dependencies
RUN apt-get update \
    && apt-get install -y git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install dependencies as root
COPY package.json package-lock.json ./
RUN npm ci

# Fix permissions for node user
RUN chown -R node:node /app

# Copy app source
COPY . .

EXPOSE 5173

# Switch to non-root user
USER node

CMD ["npm", "run", "dev"]