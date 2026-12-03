#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT/apps/web"
: "${API_ORIGIN:?set API_ORIGIN to the Railway API URL, e.g. https://serio-api.up.railway.app}"
npm run cf:build
npx wrangler deploy --var "API_ORIGIN=$API_ORIGIN"
