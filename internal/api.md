# SERIO — API Contract (v1)

Base: `http://127.0.0.1:8787` · JSON · Bearer auth.
Amounts are **shannons** (1 CKB = 100,000,000) as decimal strings. Responses include `amountCkb`.

## Auth

```
POST /v1/dev/session   { "handle": "arif", "role": "client" | "worker" | "lender" }
→ { token, user }
```

Send `Authorization: Bearer <token>`. Dev sessions replace passkey auth until the frontend
integrates WebAuthn. Tokens live 24h.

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
