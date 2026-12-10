# Serio — Technical Breakdown

## Stack

Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4 on the frontend; Hono on Node 22 for
the API and escrow engine; Postgres + Drizzle for the data layer; three real `fnn` (Fiber Network
Node, v0.10.1) processes for the payment layer; Railway for hosting.

## Why Fiber, mechanically

A **hold invoice** is an invoice the receiver cannot settle automatically:

1. The worker's node creates an invoice with a `payment_hash` but no preimage.
2. The client pays it; the HTLC reaches the receiver and the invoice becomes `Received`. Funds are
   committed on the network but not claimable, the receiver cannot settle without the preimage.
3. Serio stores the preimage sealed, and only unseals it on the client's signed approval, calling
   `settle_invoice(payment_hash, preimage)` on the exact same invoice the client already paid into.
   One invoice, one settle call. There is no second transfer.
4. Or, on rejection or timeout, `cancel_invoice(payment_hash)` returns the funds automatically.

This makes Serio trust-minimised, not trustless: the coordinator (Serio's API) can delay a release
by withholding approval, but it can never spend the funds itself, and a timeout always returns them
without anyone's cooperation.

## Node topology

```
client(8227) ──channel──▶ relay(8237) ──channel──▶ worker(8247)
```

Each node has its own data directory, its own key, and its own CKB funding address, run as three
`fnn` processes on Railway with persistent volumes. Workers can also register and route to their own
externally-hosted Fiber node over RPC; an unreachable worker node fails closed rather than silently
falling back.

## Verified on testnet, real measurements

100/100 successful hold-invoice round trips at 1 CKB:
- Lock median 181 to 260ms
- Settle median 126 to 128ms
- End to end median 385ms
- `cancel_invoice` on a `Received` hold invoice refunds in about 284ms, with exact balances
- Routing fee about 0.1% (1000 ppm)
- Channel open 8 to 55 seconds (on-chain confirmation, the only slow step)

## RPC surface actually used

```
node_info, connect_peer, open_channel, list_channels
new_invoice, get_invoice, settle_invoice, cancel_invoice
send_payment, get_payment, list_invoices
```

`hash_algorithm: "sha256"` must be set explicitly; the Fiber default returns a hash mismatch.
`list_channels` requires an explicit `params: [{}]`, not an empty array.

## Atomic cross-asset swap

The FX swap engine (CKB to RUSD, Fiber's testnet UDT, and back) uses two hold invoices sharing one
payment hash and one preimage. Settlement is refused until both legs are funded, so either both
sides of the swap settle together or neither does, there is no state where one party is paid and the
other is not.

## Data model and state machine

Escrow states: `funded → paying → locked → delivered → releasing → released` (or `refunding →
refunded`, or `expired`). Every mutation writes an idempotency-safe audit event. The receiver
invoice, not the action's own HTTP response, is treated as the source of truth; the API reconciles
against it rather than trusting its own write.

## Income credential

A signed, canonical-JSON record (`sha256` over payload + signature + issuer public key, `ed25519`
signature) totalling a worker's real settled payments over a period, with per-payment detail never
exposed, only the total and count. Verifiable publicly at `/verify/:id` with no login required.
Anchoring the credential's digest on CKB (writing it into a data cell via `ckb-cli wallet transfer
--to-data`) is an optional, explicit step an operator can take for a stronger public record; it is
not automatic on every issuance. A real anchor from this build, confirmed on testnet:
`0x1ee0a5ce89b088a0ef37fb2bff05c12b2b81a62420f7c568d46708be7b3b8c6b`.

## What is real vs. what is explicitly mocked

Real, against live Fiber testnet nodes and real hold invoices: escrow fund/lock/deliver/approve/
reject/refund, the atomic CKB/RUSD swap, corridor payout quoting, worker-owned node routing,
credential issuance and on-chain anchoring, passkey auth.

Explicitly labelled mock, not hidden: the off-ramp partner integration (PH/VN/ID corridor payouts)
uses a sandbox `PayoutAdapter` seam, since a real off-ramp requires a licensed partner Serio does not
yet have. Nothing in the money path itself is simulated.
