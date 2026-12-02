#!/usr/bin/env bash
set -euo pipefail

NAME="${1:-}"
case "$NAME" in
  client) P2P=8228; RPC=8227 ;;
  relay)  P2P=8238; RPC=8237 ;;
  worker) P2P=8248; RPC=8247 ;;
  *) echo "usage: $0 <client|relay|worker>"; exit 1 ;;
esac

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FNN="${FNN_BIN:-$HOME/.fiber/fnn}"

if [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.env"
  set +a
fi
: "${FIBER_SECRET_KEY_PASSWORD:?set FIBER_SECRET_KEY_PASSWORD in infra/fiber/.env}"

exec "$FNN" \
  -c "$ROOT/configs/testnet.yml" \
  -d "$ROOT/nodes/$NAME" \
  --fiber-listening-addr "/ip4/127.0.0.1/tcp/$P2P" \
  --fiber-announce-listening-addr true \
  --fiber-announce-private-addr true \
  --fiber-announced-node-name "serio-$NAME" \
  --rpc-listening-addr "127.0.0.1:$RPC"
