#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "stopping web and api…"
fuser -k 3000/tcp 2>/dev/null || true
fuser -k 8787/tcp 2>/dev/null || true
ps -eo pid,args | grep "[n]ext-server" | awk '{print $1}' | xargs -r kill 2>/dev/null || true
sleep 1

echo "building web…"
npm run build --workspace @serio/web

echo "starting api and web…"
( nohup npm run api:start > /tmp/serio-api.log 2>&1 & )
( nohup npm run start --workspace @serio/web > /tmp/serio-web.log 2>&1 & )

for _ in $(seq 1 30); do
  if curl -fsS -m 2 http://127.0.0.1:8787/health >/dev/null 2>&1 \
     && curl -fsS -m 2 http://127.0.0.1:3000/api/health >/dev/null 2>&1; then
    echo "ready — api :8787, web :3000, proxy ok"
    exit 0
  fi
  sleep 1
done

echo "not ready; see /tmp/serio-api.log and /tmp/serio-web.log" >&2
exit 1
