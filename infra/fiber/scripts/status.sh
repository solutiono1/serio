#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
for pair in "client:8227" "relay:8237" "worker:8247"; do
  name="${pair%%:*}"; port="${pair##*:}"
  printf '=== %s (:%s) ===\n' "$name" "$port"
  curl -sS -m 3 -X POST "http://127.0.0.1:$port/" \
    -H 'Content-Type: application/json' \
    -d '{"jsonrpc":"2.0","id":1,"method":"node_info","params":[]}' \
    | python3 -c "import sys,json;d=json.load(sys.stdin).get('result',{});print('pubkey',d.get('pubkey'));print('version',d.get('version'));print('channels',d.get('channel_count'),'peers',d.get('peers_count'))" 2>/dev/null || echo "not running"
done
