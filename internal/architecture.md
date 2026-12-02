# SERIO — Architecture

Status: draft v1 · Dec 2, 2026 · supersedes nothing.

## 0. One-paragraph summary

Serio is a Next.js web app talking to a Hono API over typed RPC. The API owns project/milestone
state in Postgres, but **money and authority live in Fiber**. Three `fnn` nodes (client, relay,
worker) run on Railway with persistent volumes. The API creates hold invoices, stores only a
**sealed** preimage, and releases it on signed approval. An indexer consumes Fiber events and
writes an auditable payment ledger. An income credential is a client-signed ed25519 statement,
optionally anchored to a CKB cell. There are **no custom contracts in the MVP** — Fiber's
FundingLock and CommitmentLock already secure the channels.

## 1. System diagram

```mermaid
flowchart TB
  subgraph Browser["Browser (Next.js 16)"]
    L["Landing /"]
    O["Onboarding /start<br/>passkey or wallet"]
    A["App /app<br/>dashboard · deal room · income"]
    P["Public /claim /verify"]
  end

  subgraph Railway["Railway project"]
    WEB["web — Next.js 16<br/>Tailwind v4 · GSAP · canvas"]
    API["api — Hono on Node<br/>RPC · escrow engine · SSE"]
    IDX["indexer + schedulers<br/>Fiber events → DB · expiry"]
    DB[("Postgres<br/>Drizzle ORM")]
    N1["fnn client"]
    N2["fnn relay"]
    N3["fnn worker"]
  end

  subgraph CKB["CKB Testnet L1"]
    FS["Fiber scripts<br/>FundingLock · CommitmentLock"]
    CN["CKB node RPC<br/>testnet.ckbapp.dev"]
  end

  L --> WEB
  O --> WEB
  A --> WEB
  P --> WEB
  WEB -->|"tRPC / HTTPS"| API
  API --> DB
  API -->|"JSON-RPC"| N1
  API -->|"JSON-RPC"| N3
  N1 <-->|"P2P WSS/TCP"| N2
  N2 <-->|"P2P WSS/TCP"| N3
  N1 -->|"funding / close"| FS
  N3 -->|"funding / close"| FS
  FS --> CN
  IDX -->|"pubsub / poll"| N1
  IDX --> DB
```

## 2. Escrow sequence

```mermaid
sequenceDiagram
  autonumber
  participant U as Client
  participant S as Serio API
  participant W as Worker node
  participant C as Client node
  participant R as Relay

  U->>S: create project + milestones
  S->>W: new_hold_invoice(amount, payment_hash)
  W-->>S: invoice + payment_hash
  S->>S: seal preimage (KMS / passkey-wrapped)
  S-->>U: invoice + "funds will be locked"
  U->>C: send_payment(invoice)
  C->>R: HTLC
  R->>W: HTLC (held, not settled)
  W-->>S: invoice status = Received
  S-->>U: FUNDED ✓  (preimage still sealed)
  Note over U,W: work happens
  U->>S: approve(milestone) + wallet signature
  S->>S: verify signature, unseal preimage
  S->>W: settle_invoice(payment_hash, preimage)
  W-->>C: payment settles
  S-->>U: receipt (amount, fee, latency)
  alt rejected
    U->>S: reject(milestone)
    S->>W: cancel_invoice(payment_hash)
    W-->>C: funds return
  end
```

## 3. Stack

| Layer | Choice | Why |
|---|---|---|
| Web | Next.js 16 (App Router), React 19, TypeScript, Tailwind v4 | Matches Float; Next 14 EOL/CVE |
| Motion | GSAP + native canvas | Reference site uses canvas + scroll/pointer motion |
| API | Hono on Node 22, Railway | Long-lived node RPC + payment loop; typed RPC |
| DB | Postgres + Drizzle (PGlite in dev) | Same SQL locally and in production |
| Fiber | `fnn` v0.10.1 (evaluate v0.11.0-rc2) | Stable; rc2 adds hosted LSP |
| Nodes | 3 × `fnn` on Railway + volumes | Liquidity control, multi-hop, no public LSP |
| Indexer | Node worker + Fiber pubsub/poll | Payment ledger + escrow expiry |
| Auth | Passkey (WebAuthn PRF) first; JoyID/CCC optional | Non-custodial, no seed phrase |
| Chain | CKB testnet | Hackathon; mainnet later |
| Contracts | None custom (Fiber scripts) | Deliberate scope cut; see §8 |

## 4. Data model (Postgres)

```sql
users            (id, handle, email, created_at, role_hint)
identities       (id, user_id, kind, value, verified_at)          -- email, phone, joyid, ckb_pubkey
wallets          (id, user_id, address, pubkey, kind, is_primary)
projects         (id, client_id, title, description, currency, total, status, created_at)
milestones       (id, project_id, idx, title, amount, state, due_at)
escrows          (id, milestone_id, payment_hash, preimage_sealed, amount,
                  state, expires_at, funded_at, released_at, refunded_at)
payments         (id, escrow_id, fiber_payment_hash, direction, amount, fee,
                  status, created_at, settled_at)
credentials      (id, subject_id, issuer_id, period_start, period_end,
                  total_amount, payment_count, currency, signature, anchor_tx, created_at)
nodes            (id, name, pubkey, rpc_url, status, last_seen)
channels         (id, node_id, peer_pubkey, capacity, local_balance, state)
events           (id, actor_id, entity, entity_id, action, payload, created_at)
```

**Authority rule:** Postgres is authoritative for project/social state; Fiber/channel state is
authoritative for money. On conflict, reconcile toward the chain and write an `events` row.

## 5. Escrow state machine

```
draft ──fund──▶ funded ──Received──▶ locked ──deliver──▶ delivered
  │                │                    │                   │
  │                │                    │                   ├─approve──▶ released
  │                │                    │                   └─reject───▶ refunded
  │                └─expire─────────────┴───────────────────▶ expired
  └─cancel──────────────────────────────────────────────────▶ cancelled
```

Rules:
- `released` is terminal; requires a valid client signature + unsealed preimage.
- `refunded` requires cancel confirmation from the node.
- `expired` fires from the scheduler at `expires_at + grace`.
- Every transition writes an `events` row and is idempotent on `(escrow_id, transition)`.

## 6. API surface (typed RPC)

```
auth.createPasskeyIdentity(handle, attestation)
auth.connectWallet(address, signature, nonce)
auth.session()

projects.create({title, description, currency, milestones[]})
projects.list()
projects.get(id)

escrow.fund(milestoneId)            -> {invoice, paymentHash}
escrow.status(milestoneId)          -> state
escrow.deliver(milestoneId)
escrow.approve(milestoneId, sig)    -> receipt
escrow.reject(milestoneId, sig)     -> refund
escrow.subscribe(milestoneId)       -> SSE stream

income.preview(period)              -> {total, count}
income.issue(period)                -> credential
income.verify(credentialId)         -> {valid, issuer, total, count, anchored}

claim.redeem(token)                 -> {userId, wallet}
```

All mutations: idempotency key, authz check, audit event, persisted-row response.

## 7. Node topology and liquidity

```
client node ──500 CKB──▶ relay node ──500 CKB──▶ worker node
   (funds)                (routing)               (receives)
```
- Both channels pre-funded before the demo.
- Relay exists so the demo shows real multi-hop and so worker inbound capacity is controlled.
- Production: worker runs their own node/wallet; Serio is the LSP/relay.
- `announce_private_addr: true` for Railway private networking; or dial the public relay over WSS.
- Fallback if Railway networking fails: one VPS running all three `fnn` processes + Docker.

## 8. Contracts

**MVP: none custom.** Channels are secured by Fiber's on-chain scripts:
`FundingLock` (multi-sig funding output) and `CommitmentLock` (revocation + dispute).
Deployment only requires script/cell-dep config from the v0.10.1 release templates.

**Phase 2 (optional):** `CredentialRegistry` — a small CKB type script storing
`sha256(credential_json)` + issuer pubkey, so a credential can be anchored and revoked.
Do not build this before the payment flow is reliable.

## 9. Income credential

Canonical JSON, sorted keys, UTF-8, no floats:

```json
{
  "v": 1,
  "issuer": "ckb1.../pubkey",
  "subject": "ckb1.../pubkey",
  "period": {"from": "2026-01-01", "to": "2026-12-01"},
  "total": "4200000",
  "count": 212,
  "currency": "IDR",
  "issued_at": "2026-12-02T10:00:00Z"
}
```
Signature: ed25519 over `sha256(canonical_json)`. Verification page recomputes the hash, checks the
issuer signature (published in `/.well-known/serio-issuers.json`), and optionally reads the CKB
anchor. **No per-payment rows are exposed.**

## 10. Float mapping

| Float | Serio |
|---|---|
| Magic email → wallet | Passkey/email onboarding → CKB wallet |
| Identity resolution (ENS/Farcaster/email) | Handle/phone/email → CKB address; claim links |
| Universal Account (EIP-7702) | Not needed; Serio identity = CKB pubkey + node |
| Send | Payout release |
| Split | Revenue splits between collaborators (Phase 2) |
| Leash | Client → escrow funding authorisation (capped, expiring, revocable) |
| Pledge | Milestone escrow state machine (locked → resolved/refunded) |
| `/claim/[token]` | Worker claims payout without an account |
| tRPC/Hono/Postgres/Drizzle | Same architecture, Node runtime |
| Indexer + cron | Fiber event indexer + escrow expiry/release reminders |
| `prove-*.mjs` | Serio proof scripts for fund/release/refund |
| Docs system | Adopted verbatim |

## 11. UI integration

The frontend consumes only typed API calls; no direct node RPC in the browser. Live balance updates
via SSE (`escrow.subscribe`). The landing canvas scene is client-only and GPU-light; it must respect
`prefers-reduced-motion` and pause when off-screen.

## 12. Deployment

```
Railway project: serio
  web        Next.js standalone        public domain
  api        Hono + Node 22            private
  indexer    Node worker               private
  postgres   managed                   private
  fnn-client volume /data/client       private
  fnn-relay  volume /data/relay        private
  fnn-worker volume /data/worker       private
```
Secrets: `FIBER_RPC_URL_*`, `FIBER_SECRET_KEY_PASSWORD`, `DATABASE_URL`, `SESSION_SECRET`,
`CREDENTIAL_SIGNING_KEY`, `ISSUER_PUBKEY`. No secrets in the repo.

## 13. Failure modes

| Failure | Behaviour |
|---|---|
| Node offline | Payments queue/fail; UI shows "network unavailable"; escrow stays locked |
| Worker offline at receive | HTLC expires; escrow returns to `funded`; retry |
| API crash mid-release | Idempotent retry via `events`; reconcile from node |
| Preimage sealed key lost | Escrow cannot settle → auto-refund path; documented |
| Railway volume lost | Node identity lost → channels unrecoverable; daily backup to object storage |
| Clock skew | Use node timestamps; never trust client time for expiry |

## 14. Implemented API (v1)

`apps/api` exposes the escrow, credential and claim surface in `internal/api.md`. The escrow
engine lives in `apps/api/src/services/escrow.ts`; the indexer polls the receiver invoice every
second and publishes SSE. PGlite persists to `apps/api/.data/pglite` in dev; production uses
Postgres through `@serio/db`.

End-to-end test: `npm run api:test` (real Fiber testnet payments). Last run: PASS.
