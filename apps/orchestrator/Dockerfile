FROM node:20-alpine AS base
WORKDIR /app

# Install dependencies
COPY package.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/orchestrator/package.json ./apps/orchestrator/

RUN npm install --workspace=apps/orchestrator --workspace=packages/shared

# Copy source
COPY packages/shared ./packages/shared
COPY apps/orchestrator ./apps/orchestrator

# Build
WORKDIR /app/apps/orchestrator
RUN npx tsc

# Production stage
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/apps/orchestrator/dist ./dist
COPY --from=base /app/packages/shared/src ./packages/shared/src

EXPOSE 8080
CMD ["node", "dist/server.js"]
