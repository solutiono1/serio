# Serio

**Escrow that can't be frozen.**

Serio is a non-custodial escrow and instant payout rail for cross-border contract work. A client
locks the budget in a Fiber payment channel before work starts. The worker verifies the funds are
committed. Approval releases the payment to the worker's own wallet in about 130 ms. Every settled
payment becomes a private, portable income credential the worker owns.

**Live app:** [serio.iamsolution.dev](https://serio.iamsolution.dev) · **API:** [api-production-d4df842c.up.railway.app/health](https://api-production-d4df842c.up.railway.app/health) · **Network:** CKB testnet
**Docs:** [Architecture](docs/ARCHITECTURE.md) · [API](internal/api.md) · [Deployment](internal/deploy.md)

![Serio landing](docs/screens/landing.png)

> Testnet preview with no real value at risk. Every screenshot below is the deployed app against
> the deployed API, real Fiber nodes and Neon — no mock data, no mockups.

## The problem

Cross-border contract workers are paid late, in cash, or through platforms that hold their money
and can freeze it. They have no provable income, so they cannot access credit. Two failures, one
cause: the platform sits between the worker and their money.

The obvious fixes fail for different reasons. Card rails charge a fixed fee per payout, so paying a
worker per milestone or per task is uneconomic. Public chains publish every salary. Payroll
databases produce records the worker does not own and cannot carry to a lender.

## What Serio does

- **Locks the budget before work.** The client funds a hold invoice; the money sits in the channel,
  not on Serio's balance sheet.
- **Releases on approval.** One click reveals the sealed preimage and settles to the worker's own
  wallet. Rejection cancels the invoice and returns the funds.
- **Turns payouts into income proof.** Each settlement feeds a canonical, ed25519-signed credential.
  A lender verifies totals and period from a public link, never individual payments.

## How it works

1. The client creates a project and milestones.
2. Serio creates a hold invoice on the worker's node with `hash_algorithm: sha256` and seals a
   random 32-byte preimage with AES-256-GCM.
3. The client pays. Funds reach the worker's node as a held HTLC, not a settled balance.
4. The worker sees `Received` and starts.
5. Approval reveals the preimage and calls `settle_invoice`. Rejection calls `cancel_invoice`.

```mermaid
sequenceDiagram
  participant Client
  participant Serio
  participant WorkerNode
  Client->>Serio: create project + milestones
  Serio->>WorkerNode: new hold invoice (sha256)
  Serio->>Serio: seal preimage (AES-256-GCM)
  Client->>WorkerNode: pay invoice
  WorkerNode-->>Serio: Received (funds held)
  Client->>Serio: approve
  Serio->>WorkerNode: settle(preimage)
  WorkerNode-->>Client: paid
```

The receiver invoice is the source of truth. The payer status can lag about a second and is treated
as a receipt, never as the trigger.

## Evidence

Measured on CKB testnet with `fnn v0.10.1`, three nodes and two channels:

| | |
|---|---|
| Escrows | **100/100**, zero failures |
| Lock latency (send → held) | median **181–260 ms**, p95 **304 ms** |
| Settle latency | median **126–128 ms**, p95 **235 ms** |
| End-to-end | median **385 ms** |
| Refund (cancel a held invoice) | **5/5**, median **284 ms**, balances restored exactly |
| Relay restart | channels recovered, balances intact, payment after restart succeeded |
| Fee | **0.1%** (0.001 CKB per 1 CKB) |

```bash
npm run api:test   # escrow, refund, credential, claim — real testnet payments
npm run ui:test    # Playwright: dashboard, deal room, SSE, verify, claim
```

Latest: API e2e **PASS**; UI e2e **PASS** with **0 console errors**; the same API e2e was run
against **Neon Postgres** (not the local fallback) and passed. Raw data and findings:
[internal/spike-p0.md](internal/spike-p0.md) and
[internal/integration-report.md](internal/integration-report.md).

## Product

| Dashboard | Deal room |
|---|---|
| ![Dashboard](docs/screens/dashboard.png) | ![Deal room](docs/screens/deal-room.png) |

| Income proof | Public verification |
|---|---|
| ![Income](docs/screens/income.png) | ![Verify](docs/screens/verify.png) |

| Claim link (mobile) | Landing (mobile) |
|---|---|
| ![Claim](docs/screens/claim.png) | ![Mobile](docs/screens/landing-mobile.png) |

## Architecture

```mermaid
flowchart LR
  U[Browser] -->|HTTPS| W[Next.js 16 / Cloudflare]
  W -->|same-origin /api| P[Route handler proxy]
  P -->|API_ORIGIN| A[Hono API]
  A -->|Drizzle| N[(Neon Postgres)]
  A -->|JSON-RPC| C[fnn client :8227]
  C -->|channel| R[fnn relay :8237]
  R -->|channel| K[fnn worker :8247]
  C & K -->|funding / close| L[CKB testnet]
  A -->|poll + SSE| C
```

- **Web** — Next.js 16, React 19, Tailwind v4, an isometric canvas scene, a fetch-based SSE client.
- **API** — Hono on Node, escrow state machine, sealed preimages, indexer, SSE, credentials, claims.
- **Database** — Postgres (Neon in production, PGlite for offline dev and tests).
- **Fiber** — three `fnn` v0.10.1 nodes: client, relay, worker.
- **Contracts** — none custom. Fiber's `FundingLock` / `CommitmentLock` secure the channels.

Full detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Endpoint contract:
[internal/api.md](internal/api.md).

## Why Fiber

| Requirement | Why not the alternative |
|---|---|
| Per-milestone micro-escrow | Card rails charge a fixed fee per payout; EVM charges a transaction per escrow |
| Private payouts | Public chains publish every salary; ZK payroll needs an extra stack |
| Worker holds the funds | A platform balance is what workers get burned by |
| Instant release | Batch payroll is why workers wait 30 days |
| Portable credential | A database record dies when the worker leaves the platform |

## Security model and limits

**Trust-minimised, not trustless.** The coordinator holds the preimage and decides when to release.
It cannot spend the funds, and a timeout returns them, but it is not eliminated. Fiber does not yet
offer arbitrary script conditions inside a channel.

- **Sealed preimages.** AES-256-GCM at rest; unsealed only inside the approve handler.
- **Receiver invoice is the source of truth.** The payer status is a receipt.
- **Auth.** `/v1/dev/session` is a development seam; passkey/WebAuthn replaces it before public use.
- **No custom contracts.** Fiber's audited scripts secure the channels.
- **Off-ramp.** A licensed partner in production; not in this MVP.
- **Testnet only.** No real value is at risk.

## Stack

| Layer | Choice |
|---|---|
| Web | Next.js 16, React 19, Tailwind v4, GSAP-free canvas motion |
| API | Hono on Node 22 |
| Data | Postgres + Drizzle (Neon; PGlite for tests) |
| Payments | Nervos CKB Fiber v0.10.1, hold invoices, keysend |
| Identity | ed25519 credentials, canonical JSON, SHA-256 |
| Deploy | Cloudflare Workers (OpenNext), Railway (API + nodes), Neon |
| Tests | `tsx` e2e against testnet, Playwright Firefox |

## Repository

```
apps/web          landing, onboarding, dashboard, deal room, income, claim, verify
apps/api          Hono API, escrow engine, indexer, SSE
packages/db       Drizzle schema; Neon/Postgres and PGlite drivers
packages/shared   canonical JSON, SHA-256, ed25519, amount helpers
infra/fiber       three-node testnet runtime, configs, spike scripts
scripts           restart, UI e2e, Cloudflare deploy
docs              architecture and real screenshots
internal          product, research, security, deployment, handoff
```

## Run it

Prerequisites: Node 22+, `fnn` v0.10.1 and `ckb-cli` (the Fiber installer provides both), testnet
CKB for three node addresses.

```bash
npm install

# three Fiber nodes — see infra/fiber/README.md
infra/fiber/scripts/run-node.sh client
infra/fiber/scripts/run-node.sh relay
infra/fiber/scripts/run-node.sh worker

# build + start API (:8787) and web (:3000), verify both
npm run restart
```

`API_ORIGIN` defaults to `http://127.0.0.1:8787` for the web proxy. Set `DATABASE_URL` to use
Postgres/Neon; without it the API uses a local PGlite directory.

> `next start` serves a fixed build. Always rebuild **and** restart — `npm run restart` does both
> and checks `/health` and `/api/health`.

## Deployment

Live now, in three pieces:

| Layer | Where | Notes |
|---|---|---|
| Web | Cloudflare Workers (OpenNext) | `serio.iamsolution.dev`, same-origin `/api` proxy |
| API + nodes | Railway, one service | Hono API and three `fnn` processes on loopback |
| Database | Neon Postgres 17 | pooled connection, schema created on boot |

The Railway container keeps the three nodes on the loopback ports they were bootstrapped with, so
channel state survives redeploys; node stores live on a Railway volume and the API reaches them at
`127.0.0.1:8227` / `:8247`. Nothing but the API is exposed.

`GET /health` reports the database and both node identities in one call:

```json
{"ok":true,"db":true,"nodes":{"client":{"ok":true,"version":"0.10.1"},"worker":{"ok":true,"version":"0.10.1"}},"sandboxPay":true}
```

Runbook, environment variables and the volume-seeding step: [internal/deploy.md](internal/deploy.md).

## Roadmap

Not built yet. In order, each step removing a piece of trust from the current design:

1. **Passkey auth and scoped wallet sessions.** `/v1/dev/session` is a development seam. WebAuthn
   replaces it, and each session is scoped to one wallet so a stolen token cannot move funds.
2. **Worker-owned node or browser node.** The worker's node runs inside Serio's container today.
   Moving it to the worker's device means Serio never holds worker key material.
3. **RUSD escrows and atomic FX.** The same hold-invoice primitive on a stable asset, with both
   legs settling together so a worker is never exposed to CKB price moves mid-deal.
4. **Credential anchoring and a lender SDK.** Write the credential digest into a CKB cell so a
   lender can check it without asking Serio, plus an SDK that verifies a batch of credentials.
5. **Off-ramp partners and corridor expansion.** Licensed payout partners in the Philippines,
   Vietnam and Indonesia, starting with the corridors the first users already use.

## License

**Proprietary — all rights reserved. Not open source.** See [LICENSE](LICENSE). Access does not
grant a license. Named hackathon judges may be granted temporary evaluation access in writing.
