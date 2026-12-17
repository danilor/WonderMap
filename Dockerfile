# syntax=docker/dockerfile:1

# WonderMap in one container: a single Node process serves the API and the built client on port 4000.
#
#   docker build -t wondermap .
#   docker run -d --name wondermap -p 127.0.0.1:4000:4000 -v wondermap-data:/data wondermap
#
# Saved maps live in /data, so keep a volume there or they are lost with the container. The app has no
# authentication: publish the port on localhost (as above) or put something that checks access in front of it.

# Node 20.19 or newer works; 26 is what the project is developed on.
ARG NODE_VERSION=26


# The workspace manifests and the lockfile alone, so the install layers below are reused until a dependency changes.
FROM node:${NODE_VERSION}-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./
COPY illustrations/package.json illustrations/
COPY client/package.json client/
COPY server/package.json server/


# Every dependency, dev tools included: type-checks and builds client/dist and server/dist.
FROM base AS build
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY tsconfig.base.json ./
COPY illustrations illustrations
COPY client client
COPY server server
# The Story page shows STORY.md and its pictures, which the client bundles (client/src/pages/story/storyContent.ts).
# .dockerignore lets in only those, so this is not the whole docs folder.
COPY STORY.md ./
COPY docs docs
RUN npm run build


# What the server needs at run time (Express and its dependencies).
FROM base AS prod-deps
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --workspace=server --no-audit --no-fund


FROM node:${NODE_VERSION}-alpine AS runtime

LABEL org.opencontainers.image.title="WonderMap" \
      org.opencontainers.image.description="A web-based fantasy map painter: the editor and its API in one Node process." \
      org.opencontainers.image.source="https://github.com/danilor/WonderMap"

# tini runs as PID 1: Node alone ignores SIGTERM there (the server has no handler), so `docker stop` would wait for the
# timeout and kill it. /data is made before the VOLUME line so that a new volume starts out writable by the node user.
RUN apk add --no-cache tini \
 && mkdir /data \
 && chown node:node /data

ENV NODE_ENV=production \
    PORT=4000 \
    DATA_DIR=/data

WORKDIR /app
COPY --from=prod-deps /app/node_modules node_modules
# server/package.json is what makes the compiled files ES modules. The layout matches the repository, where the server
# looks for the client in ../client/dist (CLIENT_DIST).
COPY --from=base /app/server/package.json server/package.json
COPY --from=build /app/server/dist server/dist
COPY --from=build /app/client/dist client/dist

USER node
VOLUME /data
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/api/health" || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "server/dist/index.js"]
