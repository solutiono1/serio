# Serio — Architecture

## System

```mermaid
flowchart LR
  U[Browser] -->|HTTPS| W[Next.js 16 / Cloudflare]
  W -->|same-origin /api| P[Route handler proxy]
  P -->|API_ORIGIN| A[Hono API]
  A -->|Drizzle| N[(Neon Postgres)]
  A -->|JSON-RPC| C[fnn client :8227]
  A -->|JSON-RPC| K[fnn worker :8247]
  A -->|optional| O[worker-owned fnn]
  C -->|channel| R[fnn relay :8237]
  R -->|channel| K
  C & K -->|funding / close| L[CKB testnet]
  A -->|poll + SSE| C
```

The API is authoritative for project/social state. Fiber and CKB are authoritative for money.
On conflict, reconcile toward the chain and write an audit event.

## Components

| Component | Responsibility |
|---|---|
| `apps/web` | Landing, onboarding, dashboard, deal room, swap, payouts, income, claim, public verify |
| `apps/api` | Auth, projects, escrow engine, FX, corridors, anchoring, indexer, SSE, claims |
| `packages/db` | Drizzle schema; Neon/Postgres in production, PGlite in tests |
| `packages/shared` | Canonical JSON, SHA-256, ed25519, assets, shannon/CKB helpers |
| `packages/lender-sdk` | Credential verification and policy checks for lenders |
| `infra/fiber` | Node configs, start/stop scripts, spike harness |

## Escrow state machine

```
funded ──pay──▶ paying ──Received──▶ locked ──deliver──▶ delivered
                                        │                    │
                                        └──approve──▶ releasing ──▶ released
funded | locked | delivered ──reject──▶ refunding ──▶ refunded
any non-terminal ──expiry──▶ expired
```

- `fund` creates a hold invoice with `hash_algorithm: sha256` and seals a 32-byte preimage.
- `approve` unseals the preimage and calls `settle_invoice`; `reject` calls `cancel_invoice`.
- The indexer polls the **receiver invoice**; the payer payment status is a receipt only.
- Every transition writes an `events` row and publishes an SSE frame.

## Data model

```
users (node_rpc for a worker-owned node), sessions (scope, credential_id, wallet)
passkeys, webauthn_challenges
projects, milestones
escrows (payment_hash, sealed preimage, state, timestamps)
payments (fiber payment hash, fee, status)
credentials (canonical payload, signature, public key, anchor tx)
claims (token hash, expiry, redeemed_by)
fx_quotes, fx_swaps (two invoices, one payment hash)
payouts (corridor, local amount, sandbox reference)
events, idempotency
```

Amounts are shannon strings (1 CKB = 100,000,000); the API returns `amountCkb` for display. No
floats cross a money boundary.

## Trust model

| Capability | Serio | Client | Worker | Protocol |
|---|---|---|---|---|
| Spend escrowed funds | No | No | No | — |
| Reveal preimage | Yes (sealed) | Requests | No | — |
| Delay release | Yes | Can refuse approval | — | — |
| Force refund | No | Requests | No | Timeout |
| Freeze indefinitely | No | No | No | HTLC expiry |

The coordinator is a release service, not a custodian. This is intentionally weaker than a
trustless script escrow, and the docs say so.

## Atomic FX

A quote creates two hold invoices that share one payment hash and one sealed preimage. Each side
funds the leg it owes; `settle` is refused until both invoices are `Received`, then one preimage
settles both. The swap is all-or-nothing at the invoice layer, so no custom contract is required.
Rates are operator-supplied and labelled indicative. RUSD invoices carry the whitelisted UDT script;
settlement needs RUSD liquidity in the channel.

## Corridors

`services/corridor.ts` holds the corridor registry and a `PayoutAdapter` boundary. The only adapter
is a sandbox that returns a `SBX-` reference; a licensed partner replaces it without touching the
escrow engine. Payouts are owner-scoped and quote-labelled indicative.

## Worker-owned nodes

A worker may register their own Fiber node. `workerRpcFor()` routes that worker's invoices,
settlements and refunds to it. Registration is worker-only and fails closed on an unreachable node.
The bundled worker node remains the default.

## Credential

Canonical JSON, sorted keys, no floats:

```json
{
  "v": 1,
  "issuer": "serio",
  "subject": "maya",
  "period": { "from": "2026-11-01T00:00:00.000Z", "to": "2026-12-01T00:00:00.000Z" },
  "total": "10.00000000",
  "count": 1,
  "currency": "CKB",
  "issued_at": "2026-12-03T00:00:00.000Z"
}
```

Signature: ed25519 over `sha256(canonical_json)`. Public verification recomputes the digest and
checks the signature; individual payments are never exposed.

## Failure modes

| Failure | Behaviour |
|---|---|
| Node offline | State stays; indexer retries; UI shows the last known state |
| Worker offline at receive | HTLC expires; escrow returns to `funded`; retry |
| API crash mid-release | Idempotent transition; reconcile from the node |
| Preimage seal key lost | Escrow cannot settle; refund path via timeout |
| Volume lost | Node identity and channels lost; daily backups required |
| Stale web build | `/api/[...path]` 404s; rebuild **and** restart (`npm run restart`) |

## Deployment shape

```
Cloudflare Workers          Railway service "api"                  Neon
serio.iamsolution.dev  →    /api proxy → Hono API :8080  →  Postgres 17
                            fnn client :8227  fnn relay :8237  fnn worker :8247
                            node stores on the /data volume
```

One Railway container runs the API and three `fnn` processes on loopback, with one volume for node
stores. Neon is external. Cloudflare serves the Next.js app and proxies `/api/*` to `API_ORIGIN`.
The nodes keep their bootstrap loopback ports so channel state reconnects after a redeploy.
