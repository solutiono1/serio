FROM node:22-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production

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

EXPOSE 8787
CMD ["npx", "tsx", "apps/api/src/index.ts"]
