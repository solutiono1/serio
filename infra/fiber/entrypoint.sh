#!/usr/bin/env bash
# Container entrypoint: three Fiber nodes on localhost + the Serio API.
#
# Node stores live on the persistent volume at $FIBER_DATA_DIR. A snapshot
# tarball at $FIBER_DATA_DIR/nodes.tar.gz (uploaded with
# `railway volume files upload`) is extracted on boot and then deleted, so it
# only applies once. The nodes keep the loopback ports they were bootstrapped
# with, so channel state reconnects to its peers without re-opening channels.
# Everything is loopback-only; nothing but the API is exposed.
set -euo pipefail

DATA_DIR="${FIBER_DATA_DIR:-/data}"
CONFIG="/opt/serio/fiber/testnet.yml"
SEED="$DATA_DIR/nodes.tar.gz"

: "${FIBER_SECRET_KEY_PASSWORD:?FIBER_SECRET_KEY_PASSWORD must be set}"

mkdir -p "$DATA_DIR"

if [ -f "$SEED" ]; then
  echo "[entrypoint] extracting node-store snapshot from $SEED"
  rm -rf "$DATA_DIR/client" "$DATA_DIR/relay" "$DATA_DIR/worker"
  tar xzf "$SEED" -C "$DATA_DIR"
  rm -f "$SEED"
  echo "[entrypoint] snapshot applied"
elif [ -d "$DATA_DIR/client" ]; then
  echo "[entrypoint] using existing node stores in $DATA_DIR"
else
  echo "[entrypoint] WARNING no node snapshot found; nodes start with fresh identities"
fi

start_node() {
  local name="$1" p2p="$2" rpc="$3"
  echo "[entrypoint] starting fnn $name (p2p :$p2p, rpc :$rpc)"
  fnn -c "$CONFIG" -d "$DATA_DIR/$name" \
    --fiber-listening-addr "/ip4/127.0.0.1/tcp/$p2p" \
    --fiber-announce-listening-addr true \
    --fiber-announce-private-addr true \
    --fiber-announced-node-name "serio-$name" \
    --rpc-listening-addr "127.0.0.1:$rpc" \
    >>"$DATA_DIR/$name.log" 2>&1 &
}

start_node client 8228 8227
start_node relay 8238 8237
start_node worker 8248 8247

for port in 8227 8237 8247; do
  ready=0
  for _ in $(seq 1 60); do
    if curl -sf -m 2 -X POST "http://127.0.0.1:$port/" \
      -H 'content-type: application/json' \
      -d '{"jsonrpc":"2.0","id":1,"method":"node_info","params":[]}' >/dev/null; then
      echo "[entrypoint] rpc :$port ready"
      ready=1
      break
    fi
    sleep 2
  done
  [ "$ready" = 1 ] || echo "[entrypoint] WARNING rpc :$port not ready; API will retry"
done

echo "[entrypoint] starting Serio API on :${PORT:-8787}"
exec npx tsx apps/api/src/index.ts
