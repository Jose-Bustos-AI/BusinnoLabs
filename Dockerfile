# Multi-stage build for Businnovalabs
# Production-ready Docker image

# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./
COPY vite.config.ts ./
COPY tailwind.config.ts ./
COPY postcss.config.js ./
COPY components.json ./

# Install dependencies
RUN npm ci --only=production=false

# Copy source code
COPY client/ ./client/
COPY server/ ./server/
COPY shared/ ./shared/
COPY docs/ ./docs/

# Build application
ENV NODE_ENV=production
RUN npm run build

# Production stage
FROM node:18-alpine AS runtime

# Install PostgreSQL client for migrations
RUN apk add --no-cache postgresql-client

# Create app user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S businnova -u 1001

WORKDIR /app

# Copy built application
COPY --from=builder --chown=businnova:nodejs /app/dist ./dist
COPY --from=builder --chown=businnova:nodejs /app/client/dist ./client/dist
COPY --from=builder --chown=businnova:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=businnova:nodejs /app/package.json ./package.json

# Copy SQL files for migrations
COPY --from=builder --chown=businnova:nodejs /app/docs/sql ./docs/sql

# Copy Drizzle configuration
COPY --chown=businnova:nodejs drizzle.config.ts ./
COPY --chown=businnova:nodejs migrations/ ./migrations/

# Create directory for attached assets
RUN mkdir -p /app/attached_assets && chown businnova:nodejs /app/attached_assets

USER businnova

EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:5000/api/products', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

CMD ["node", "dist/server/index.js"]