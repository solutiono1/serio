# SERIO — API Contract (v1)

Base: `http://127.0.0.1:8787` · JSON · Bearer auth.
Amounts are **shannons** (1 CKB = 100,000,000) as decimal strings. Responses include `amountCkb`.

## Auth

```
POST /v1/dev/session   { "handle": "arif", "role": "client" | "worker" | "lender" }
→ { token, user }
```

Send `Authorization: Bearer <token>`. Tokens live 24h.

`POST /v1/dev/session` is a development seam and returns **403** when
`ALLOW_DEV_SESSIONS=false` (the default when `NODE_ENV=production`). Production auth is passkeys.

## Passkeys (WebAuthn)

```
POST /v1/auth/register/options  { "handle": "maya" }
POST /v1/auth/register/verify   { "handle": "maya", "response": <attestation>, "name"?: "…" }
POST /v1/auth/login/options     { "handle": "maya" }
POST /v1/auth/login/verify      { "handle": "maya", "response": <assertion> }
→ { token, user, session }

GET    /v1/auth/session
GET    /v1/auth/sessions                       // sessions for this user
DELETE /v1/auth/sessions/:id                   // revoke one session
POST   /v1/auth/wallet         { "wallet": "ckt1…" }
```

Challenges are single-use with a 5-minute TTL. Registration stores the COSE public key; every
assertion is signature-checked and the counter persisted. A session is scoped to the credential that
created it and can be bound to one wallet address.

## Worker-owned node

```
GET    /v1/worker/node
POST   /v1/worker/node   { "rpc": "http://127.0.0.1:8237" }   // worker only
DELETE /v1/worker/node
→ { node: { rpc, pubkey, ok } | null }
```

When registered, that worker's invoices, settlements and refunds execute against their node.
Registration is worker-only; an unreachable node returns **502** and is not stored. Unregistering
returns the worker to the bundled node.

## Assets

```
GET /v1/assets
→ [ { symbol: "CKB", decimals: 8, udt: null },
    { symbol: "RUSD", decimals: 8, udt: { code_hash, hash_type, args } } ]
```

Project currency is `CKB` or `RUSD`. Invoices pass `udt_type_script` for RUSD. RUSD invoice
creation works; settlement requires RUSD liquidity in the channel.

## Projects and milestones

```
POST /v1/projects
{
  "title": "Logo sprint",
  "workerHandle": "maya",              // optional; omit for a claim link
  "milestones": [
    { "title": "Logo", "amount": "1000000000" },
    { "title": "Guidelines", "amount": "500000000" }
  ]
}
→ { id, clientId, workerId, totalAmount, milestones: [...] }

GET  /v1/projects
GET  /v1/projects/:id
```

## Escrow

```
POST /v1/milestones/:id/fund
→ escrow { id, state:"funded", amount, amountCkb, paymentHash, invoice, ... }

POST /v1/escrows/:id/pay          // SANDBOX: client node pays the hold invoice
→ { payment, escrow }

GET  /v1/escrows/:id              // syncs with the node first
POST /v1/escrows/:id/sync
POST /v1/escrows/:id/deliver      // worker
POST /v1/escrows/:id/approve      // client → settle, releases funds
POST /v1/escrows/:id/reject       // client → cancel, refunds
```

State machine:

```
funded ──pay──▶ paying ──Received──▶ locked ──deliver──▶ delivered
                                        │                    │
                                        └──approve──▶ releasing ──▶ released
funded | locked | delivered ──reject──▶ refunding ──▶ refunded
any non-terminal ──expiry──▶ expired
```

The **receiver invoice** is the source of truth. The payer payment status can lag ~1s and is a
receipt, not the trigger.

### Live updates (SSE)

```
GET /v1/escrows/:id/events
event: snapshot   data: { ...escrow }
event: state      data: { "state": "locked" }
```

## Income credential

```
POST /v1/income   { "from": "2026-11-01T00:00:00Z", "to": "2026-12-02T00:00:00Z" }
→ { id, payload, total, count, currency, signature, publicKey, createdAt }

GET  /v1/income
GET  /verify/:id      // public, no auth
→ { valid, credentialId, issuer, subject, period, total, count, currency, signature, publicKey }
```

Credential payload is canonical JSON, signed with ed25519 over `sha256(canonical(payload))`.
`total` is CKB with 8 decimals. Tampering flips `valid` to false.

## Claims

```
POST /v1/claims              { "escrowId": "..." }   // client; project must have no worker
→ { token, expiresAt, escrowId, amount, amountCkb, projectTitle }

GET  /v1/claims/:token       // public preview
POST /v1/claims/:token/redeem                        // authenticated worker
→ { project, escrowId, amount, amountCkb }
```

Single-use, 7-day TTL. Redeeming assigns the project's `worker_id`.

## Atomic FX swaps

```
POST /v1/fx/quotes   { "makerHandle": "maya", "fromAsset": "CKB", "toAsset": "RUSD",
                       "fromAmount": "100000000" }
→ { id, fromAsset, toAsset, fromAmount, toAmount, rate, expiresAt }

POST /v1/fx/swaps    { "quoteId": "…" }
→ { id, makerId, takerId, paymentHash, makerInvoice, takerInvoice, state:"open", … }

GET  /v1/fx/swaps/:id                 // maker, taker only (else 403)
POST /v1/fx/swaps/:id/fund            // either party; pays the leg they owe
POST /v1/fx/swaps/:id/settle          // 409 until both legs are Received
```

Both invoices share one payment hash and one sealed preimage. Settlement is refused before both legs
are funded, and is idempotent afterwards. Rates are operator-supplied (`FX_RATES`), not a feed.

## Corridors and payouts

```
GET  /v1/corridors
→ [ { code:"PH", country, currency, rate, feeBps, minCkb, maxCkb, etaMinutes, methods, partner } ]

POST /v1/payouts/quote   { "corridor": "PH", "amountCkb": "1000000000" }
→ { feeCkb, netCkb, localAmount, rate, indicative:true, expiresAt, … }

POST /v1/payouts         { "corridor":"PH", "amountCkb":"…", "accountName":"…",
                           "accountNumber":"…", "method":"bank"|"ewallet" }
→ { payout: { state:"sandbox_queued", reference:"SBX-…", … }, quote }
GET  /v1/payouts
```

Payouts are scoped to their owner. The only adapter is a sandbox; no licensed partner is connected.

## Credential anchoring

```
GET  /v1/credentials/:id/anchor   // owner: digest to write on chain + current anchor
POST /v1/credentials/:id/anchor   { "txHash": "0x…" }
→ { credentialId, digest, anchor: { txHash, status, confirmed, explorer } }
```

`GET /verify/:id` includes `anchor` (or `null`). The API reads the transaction from CKB RPC and
checks the data field against the digest before setting `confirmed`.

## Ops

```
GET /health
→ { ok, db, nodes: { client, worker }, sandboxPay }
```

Sandbox payments are controlled by `SANDBOX_PAY=true`. In production the client pays from its own
node; the API never holds the payer's key.

## curl

```bash
TOKEN=$(curl -s -X POST localhost:8787/v1/dev/session \
  -H 'content-type: application/json' \
  -d '{"handle":"arif"}' | python3 -c 'import sys,json;print(json.load(sys.stdin)["token"])')

curl -s localhost:8787/v1/projects \
  -H "authorization: Bearer $TOKEN"
```

## Malformed ids

Any `:id` that is not a UUID returns **404**, never 500. Applies to `/verify/:id`,
`/v1/projects/:id`, `/v1/escrows/:id`, and `/v1/milestones/:id/fund`, plus `/v1/claims`
(which validates the body with Zod first). Covered by `npm run api:test`.
