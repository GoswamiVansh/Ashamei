# One image: the Express API also serves the built React client (see the SPA
# catch-all in server/src/index.ts). Build from the repo root:
#   docker build --platform linux/amd64 -t ghcr.io/esg-global-partners/ashamei .
# or just run build.bat, which also pushes to GHCR.

# ─── Client build ────────────────────────────────────────────────────────────
# The output is static files, so this stage runs on the builder's own platform
# instead of being emulated when cross-building.
FROM --platform=$BUILDPLATFORM node:24-bookworm-slim AS client
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
# Leave unset so the SPA calls the API on its own origin (this same server).
# Vite inlines it at build time; set it only to point at a separate API host.
ARG VITE_API_URL
ARG VITE_SITE_URL
RUN npm run build

# ─── Server build ────────────────────────────────────────────────────────────
FROM node:24-bookworm-slim AS server
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci
COPY server/ ./
RUN npm run build

# ─── Production dependencies ─────────────────────────────────────────────────
# A separate install so dev dependencies (tsx, typescript, @types) never reach
# the image. bcrypt ships a glibc prebuild, which matches the release base.
FROM node:24-bookworm-slim AS install
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

# ─── Init process + writable dirs ────────────────────────────────────────────
# Linux gives PID 1 no default signal handling. tini runs as PID 1 instead,
# forwards SIGTERM to node (which drains and closes the DB) and reaps children.
# The static build needs no libc, so it runs unchanged on distroless.
#
# distroless has no shell to mkdir in, so the uploads dir is made here and
# copied across owned by the runtime user.
FROM node:24-bookworm-slim AS tini
RUN apt-get update \
    && apt-get install -y --no-install-recommends tini \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /out/uploads

# ─── Release ─────────────────────────────────────────────────────────────────
# Distroless: the Node runtime on glibc with no shell or package manager.
# There is no shell to exec into; run one-off commands through node instead:
#   docker exec <container> /nodejs/bin/node -e "..."
FROM gcr.io/distroless/nodejs24-debian12 AS release
LABEL org.opencontainers.image.source="https://github.com/ESG-Global-Partners/Ashamei"
WORKDIR /app/server
ENV NODE_ENV=production \
    PORT=5000

COPY --from=tini /usr/bin/tini-static /tini
COPY --from=install /app/server/node_modules ./node_modules
COPY --from=server /app/server/dist ./dist
COPY server/package.json ./
# env.clientDist resolves to ../client/dist from here, same as in the repo.
COPY --from=client /app/client/dist /app/client/dist
# Uploads are written to disk. Mount a volume here or they are lost whenever
# the container is replaced.
COPY --from=tini --chown=65532:65532 /out/ ./

# 65532 is distroless's `nonroot` user.
USER 65532:65532
EXPOSE 5000/tcp

ENTRYPOINT [ "/tini", "--", "/nodejs/bin/node", "dist/index.js" ]
