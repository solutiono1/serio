# SERIO — Fiber Integration

## 1. What Fiber gives us

- Payment channels on CKB; on-chain open/close, off-chain payments.
- Multi-hop routing; CKB + UDT (RUSD) + RGB++ assets.
- **Hold invoices** (conditional settlement), keysend (pay a pubkey without an invoice),
  invoices (BOLT-11-style), MPP (basic), watchtower, CCH (BTC↔CKB, experimental).
- JSON-RPC over HTTP; pubsub over WebSocket.
- v0.10.1 stable; v0.11.0-rc2 (Dec 2, 2026) adds the first hosted LSP cut.

## 2. The escrow primitive

A **hold invoice** is an invoice where the receiver does not settle automatically. Flow:

1. Receiver (worker node) creates an invoice with a `payment_hash` but no preimage.
2. Payer (client) pays it; the HTLC reaches the receiver and the invoice becomes `Received`.
3. Funds are **committed but not claimable**; the receiver cannot settle without the preimage.
4. The preimage holder calls `settle_invoice(payment_hash, preimage)` → payment completes.
5. Or `cancel_invoice(payment_hash)` → funds return after timeout.

Serio stores the preimage **sealed** (KMS or passkey-wrapped) and only unseals on a signed
approval. This is the escrow mechanism. It is trust-minimised: the coordinator can delay, but
cannot spend; a timeout returns funds.

Reference tutorial: `fiber.world/docs/build/hold-invoice` and
`fiber.world/docs/build/verified-result-payment`.

## 3. Node topology

```
client(8227) ──channel──▶ relay(8237) ──channel──▶ worker(8247)
```
- Each node: own data dir, own key, own CKB funding address.
- Pre-fund each with testnet CKB from `faucet.nervos.org` (rate-limited; use several addresses).
- Minimum channel: 500 CKB; 100 CKB reserve per side (V2).
- Pre-open channels 24h before demo; opening is on-chain and slow.
- `announce_private_addr: true` if using Railway private networking.
- If Railway blocks P2P, dial a public relay over WSS instead:
  `bottle.fiber.channel:443` or `bracer.fiber.channel:443`.

## 4. RPC calls we use

```
node_info
connect_peer { address | pubkey }
open_channel { pubkey, funding_amount, public }
list_channels
new_invoice { amount, currency, payment_hash, description, expiry }
parse_invoice { invoice }
send_payment { invoice } | { target_pubkey, amount, keysend: true }
get_payment { payment_hash }
settle_invoice { payment_hash, payment_preimage }   // hold invoices
cancel_invoice { payment_hash }
list_invoices
subscribe_store_changes                          // pubsub
```

Auth: localhost/LAN needs no token; public addresses require Biscuit. Keep RPC private; the browser
never talks to a node.

## 5. Testnet resources

- CKB faucet: `https://faucet.nervos.org`
- RUSD faucet: `https://testnet0815.stablepp.xyz/faucet`
- CKB testnet RPC: `https://testnet.ckbapp.dev/`
- Explorer: `https://explorer.nervos.org/aggron`
- Dashboard: `https://dashboard.fiber.channel/nodes`
- Public testnet relays: `bottle.fiber.channel` / `bracer.fiber.channel` (WSS 443, TCP 8119)
- Node download: `github.com/nervosnetwork/fiber/releases/tag/v0.10.1`

## 6. Ops notes

- Run `fnn` under a supervisor; enable `store_sync_writes: true` if holding others' funds.
- Back up the node data dir daily; a lost store can strand channels.
- Monitor: peer count, channel state, local/remote balance, pending HTLCs.
- Log every RPC call with payment hash + idempotency key.
- Never expose RPC publicly without Biscuit; prefer private networking.

## 7. Failure handling

| Case | Handling |
|---|---|
| Invoice not `Received` | Poll with backoff; show "waiting for funding" |
| Worker node offline | HTLC expiry → escrow returns to `funded`; retry |
| `settle_invoice` fails | Retry idempotently; reconcile via `get_payment` |
| Channel depleted | Rebalance or open a new channel; show "liquidity low" |
| Node restart mid-escrow | Restore from volume; reconcile invoices from node state |
| Force close | 4h timelock; avoid in demo; prefer cooperative close |

## 8. Spike checklist (P0)

- [ ] 2 nodes connected, channel `ChannelReady`.
- [ ] Hold invoice created, paid, `Received`.
- [ ] Settle with preimage; worker balance updates.
- [ ] Cancel path returns funds.
- [ ] 100 escrows at 1–2s intervals: success rate, p95 latency.
- [ ] Restart a node mid-escrow: state recovers.
- [ ] Measure open/close times for the demo script.

## 9. Verified on testnet (2026-12-02)

- Hold invoice → `Received` → `settle_invoice` → `Paid`: **100/100** at 1 CKB.
- Lock median **181–260 ms**, settle median **126–128 ms**, e2e median **385 ms**.
- `cancel_invoice` on a `Received` hold invoice refunds in **~284 ms** with exact balances.
- `hash_algorithm: "sha256"` is mandatory; the default returns `Hash mismatch`.
- Sender payment can lag receiver invoice by ~1 s; use the invoice as truth.
- `list_channels` requires `params: [{}]`.
- Relay restart recovers channels and balances; post-restart payment succeeded.
- Fee ~0.1% (1000 ppm). Channel open ~8–55 s (on-chain confirmation).

Full report: `internal/spike-p0.md`.
