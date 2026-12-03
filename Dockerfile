# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Fiber node binary (pinned). Only the release tarball is copied forward.
# ---------------------------------------------------------------------------
FROM debian:bookworm-slim AS fiber

ARG FNN_VERSION=0.10.1
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl tar \
  && rm -rf /var/lib/apt/lists/* \
  && curl -fsSL -o /tmp/fnn.tar.gz \
     "https://github.com/nervosnetwork/fiber/releases/download/v${FNN_VERSION}/fnn_v${FNN_VERSION}-x86_64-linux-portable.tar.gz" \
  && mkdir -p /out \
  && tar xzf /tmp/fnn.tar.gz -C /out \
  && install -m 0755 /out/fnn /usr/local/bin/fnn \
  && install -m 0755 /out/fnn-cli /usr/local/bin/fnn-cli \
  && fnn --version

# ---------------------------------------------------------------------------
# Serio backend: API + three Fiber nodes in one container.
# ---------------------------------------------------------------------------
FROM node:22-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl \
  && rm -rf /var/lib/apt/lists/*

# Workspace manifests first for layer caching
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/shared/package.json packages/shared/package.json

RUN npm ci \
  --workspace @serio/api \
  --workspace @serio/db \
  --workspace @serio/shared \
  --include-workspace-root

COPY packages ./packages
COPY apps/api ./apps/api

# Fiber runtime: pinned node binary, network config, entrypoint.
# Node stores are not baked into the image; they live on the /data volume and are
# seeded once from a snapshot uploaded with `railway volume files upload`.
COPY --from=fiber /usr/local/bin/fnn /usr/local/bin/fnn
COPY --from=fiber /usr/local/bin/fnn-cli /usr/local/bin/fnn-cli
COPY infra/fiber/configs/testnet.yml /opt/serio/fiber/testnet.yml
COPY infra/fiber/entrypoint.sh /usr/local/bin/serio-entrypoint
RUN chmod 0755 /usr/local/bin/serio-entrypoint

ENV PORT=8787 \
    FIBER_DATA_DIR=/data
EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=5 \
  CMD curl -fsS "http://127.0.0.1:${PORT}/health" || exit 1

CMD ["serio-entrypoint"]
