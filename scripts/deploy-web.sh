#!/usr/bin/env bash
# Build the OpenNext bundle and deploy it to Cloudflare Workers.
#
# API_ORIGIN is bound in apps/web/wrangler.jsonc, so a plain `npm run deploy:web`
# ships the current API target. Override it only when pointing at a different API:
#   API_ORIGIN='https://api.example.com' npm run deploy:web
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT/apps/web"

npm run cf:build

if [[ -n "${API_ORIGIN:-}" ]]; then
  npx wrangler deploy --var "API_ORIGIN=$API_ORIGIN"
else
  npx wrangler deploy
fi
