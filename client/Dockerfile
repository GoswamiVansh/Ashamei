# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

# Vite inlines env vars at build time, so the API origin must be known here —
# not at container start. Passed from docker-compose as a build arg.
ARG VITE_API_URL=
ENV VITE_API_URL=$VITE_API_URL
ARG VITE_SITE_URL=
ENV VITE_SITE_URL=$VITE_SITE_URL

COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --spider -q http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
