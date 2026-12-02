# SERIO — P0 Fiber Spike Report

Date: 2026-12-02 · Node: `fnn v0.10.1` (d9b6bbd) · Network: CKB testnet · Host: WSL2, 8 cores, 7.7 GB

## Verdict

**PASS.** The escrow primitive works end-to-end across two hops with real testnet funds:
funds are held in a hold invoice, released on settle, refunded on cancel, and survive a relay restart.

This is the go/no-go for the product. The go is a go.

## Topology

```
client (:8228 / rpc :8227)
   │  channel 400 CKB spendable
   ▼
relay  (:8238 / rpc :8237)
   │  channel 400 CKB spendable
   ▼
worker (:8248 / rpc :8247)
```

- client → relay: 500 CKB funded, 400 CKB spendable.
- relay → worker: 500 CKB funded, 400 CKB spendable.
- Both channels `ChannelReady`; 400 CKB routable end to end.
- 10,000 testnet CKB per node from `faucet-api.nervos.org` (`POST /claim_events`).

## Results

| Test | Result |
|---|---|
| Hold invoice reaches `Received` | ✅ |
| Payer sees `Inflight` while held | ✅ |
| Settle releases funds | ✅ |
| 100 escrows at 1 CKB | **100/100, 0 failures** |
| Lock latency (send → `Received`) | median **181–260 ms**, p95 **263–304 ms** |
| Settle latency (`settle_invoice` → `Paid`) | median **126–128 ms**, p95 **187–235 ms** |
| End-to-end (send → `Paid`) | median **385 ms** |
| Refund (cancel a held invoice) | **5/5**, median **284 ms**, balances restored exactly |
| Relay kill + restart | both channels back to `ChannelReady`, balances intact |
| Payment after restart | held **69 ms**, settled **122 ms**, `Success` |
| Fee | **0.001 CKB per 1 CKB** payment (~0.1%) |
| Channel open | ~8 s (first), ~55 s (second) — on-chain funding confirmation |

Raw data: `internal/spike/bench.json`, `bench2.json`, `refund.json`.

## Findings that change the build

1. **`hash_algorithm: "sha256"` must be set explicitly** on `new_invoice`. The default is not
   SHA-256; settling with a SHA-256 preimage returns `Hash mismatch`. The backend wrapper must
   always pass it.
2. **`cancel_invoice` works on a `Received` hold invoice**, even though `fnn-cli` help says only
   `Open`. Invoice → `Cancelled`, payer payment → `Failed`, funds returned. This makes the refund
   path viable without waiting for HTLC expiry.
3. **Sender status lags receiver status.** After settle, the worker invoice is `Paid` while the
   client payment can still be `Inflight` for ~1 s. Escrow state must be driven by the **receiver
   invoice**, not the payer payment.
4. **`final_expiry_delta` minimum is 16 h**; a 1-day invoice expiry is fine. Refunds after a hold
   should use cancel, not expiry.
5. **`list_channels` needs `params:[{}]`**, not `[]`. `node_info` accepts `[]`.
6. **Auto-accept did not contribute CKB** (relay side stayed at 0 on the client channel). Do not
   assume the acceptor funds the channel; size liquidity explicitly.
7. **Relay fee is 1000 ppm (0.1%)** at v0.10.1 defaults.
8. **Node processes need detachment** (`( ... & )`), not `nohup` inside a `cd &&` compound; one
   client died when its parent shell exited.

## Limits of this spike (do not claim otherwise)

- All three nodes are on one machine; no NAT, WSS, or public relay path was exercised.
- No offline receiver / LSP test. The worker stayed online.
- No RUSD or UDT channel. CKB only.
- No MPP, no force-close, no dispute path.
- No channel depletion-to-failure test.
- Testnet only; no real value.

## What this means for Serio

The escrow engine can be built directly on this primitive:

- **Fund** = worker creates a hold invoice (`sha256`, 1-day expiry); client pays; wait for
  `Received` on the receiver invoice.
- **Release** = coordinator reveals the sealed preimage via `settle_invoice`; ~128 ms.
- **Refund** = coordinator calls `cancel_invoice`; ~284 ms, balances restore exactly.
- **State source of truth** = receiver invoice status (`Open → Received → Paid | Cancelled`).
- **Ops** = persist node stores, expect ~8–55 s channel opens, restart-safe.

## Repro

```bash
# nodes (three terminals or detached)
infra/fiber/scripts/run-node.sh client
infra/fiber/scripts/run-node.sh relay
infra/fiber/scripts/run-node.sh worker
infra/fiber/scripts/status.sh

# escrow happy path + benchmark + refunds
python3 infra/fiber/scripts/spike.py happy
python3 infra/fiber/scripts/spike.py bench --count 20
python3 infra/fiber/scripts/spike.py refund --count 5
```
