# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

# Dependencies first so the install layer is cached across source-only changes.
COPY package*.json ./
RUN npm ci

# .dockerignore keeps the host's node_modules out, so this does not clobber
# the Linux dependencies installed above.
COPY . .
RUN npm run build

# Production stage
FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist

# Uploads are mounted as a volume in production; this is the mount point.
RUN mkdir -p uploads && chown -R node:node /app

EXPOSE 5000

USER node

# The API already exposes a health endpoint — let the orchestrator use it.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.API_PORT||process.env.PORT||5000)+'/api/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["npm", "start"]
