# Fiber Spike — Local Testnet Topology

Three `fnn v0.10.1` nodes on CKB testnet, used to prove the Serio escrow primitive.
Full results and findings: `internal/spike-p0.md`.

## Topology

```
client :8228 / rpc :8227  ──400 CKB──▶  relay :8238 / rpc :8237  ──400 CKB──▶  worker :8248 / rpc :8247
```

## Prerequisites

- `fnn` / `fnn-cli` v0.10.1 (installer puts them in `~/.fiber`, or set `FNN_BIN`)
- `ckb-cli` (installer puts it in `~/.local/bin`)
- Testnet CKB for each node (faucet: `https://faucet-api.nervos.org/claim_events`)
- `infra/fiber/.env` with `FIBER_SECRET_KEY_PASSWORD` (see `.env.example`)

## Layout

```
infra/fiber/
  configs/testnet.yml        # copied from fnn v0.10.1 release
  scripts/run-node.sh        # start one node by name
  scripts/status.sh          # node_info for all three
  scripts/spike.py           # happy / bench / refund
  nodes/<name>/              # local state (gitignored): ckb/key, fiber/, address.txt
  .env                       # password (gitignored)
```

## Start

```bash
( nohup ./infra/fiber/scripts/run-node.sh relay  > /tmp/serio-relay.log  2>&1 & )
( nohup ./infra/fiber/scripts/run-node.sh client > /tmp/serio-client.log 2>&1 & )
( nohup ./infra/fiber/scripts/run-node.sh worker > /tmp/serio-worker.log 2>&1 & )
./infra/fiber/scripts/status.sh
```

Detach with `( ... & )`; a bare `nohup` inside `cd &&` can die with the parent shell.

## Wire the channels

```bash
RELAY=/ip4/127.0.0.1/tcp/8238/p2p/<relay-peer-id>
# client and worker connect to the relay
curl -s -X POST http://127.0.0.1:8227/ -H 'Content-Type: application/json' \
  -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"connect_peer\",\"params\":[{\"address\":\"$RELAY\",\"save\":true}]}"
# client opens 500 CKB to relay; relay opens 500 CKB to worker
# then list_channels with params:[{}]
```

## Escrow run

```bash
python3 infra/fiber/scripts/spike.py happy
python3 infra/fiber/scripts/spike.py bench --count 20
python3 infra/fiber/scripts/spike.py refund --count 5
```

## Rules learned the hard way

- Always pass `hash_algorithm: "sha256"` to `new_invoice`; otherwise settle returns `Hash mismatch`.
- `cancel_invoice` works on a `Received` hold invoice; use it for refunds.
- Drive escrow state from the **receiver invoice**, not the payer payment.
- `list_channels` needs `params: [{}]`.
- Never commit `nodes/` or `.env`.

Stop everything:

```bash
./infra/fiber/scripts/stop-all.sh
```
