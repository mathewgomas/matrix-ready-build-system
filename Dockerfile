FROM node:22-slim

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
