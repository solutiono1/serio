# Serio

**Escrow that can't be frozen.**

Serio is a non-custodial escrow and instant payout rail for cross-border contract work. A client
locks the budget in a Fiber payment channel before work starts. The worker can verify the funds are
committed. Approval releases the payment to the worker's own wallet in roughly 130 ms. Every settled
payment becomes a private, portable income credential the worker owns.

Built for the **Show Me the Use Case: Fiber Network Product Hackathon** on Nervos CKB.

![Serio landing](internal/refs/landing-hero.png)

> Testnet software. The escrow is trust-minimised, not trustless. Read [Security](#security) before
> relying on it.

## Contents

- [The problem](#the-problem)
- [How it works](#how-it-works)
- [Why Fiber](#why-fiber)
- [Architecture](#architecture)
- [Repository](#repository)
- [Local development](#local-development)
- [Verification](#verification)
- [Deployment](#deployment)
- [Security](#security)
- [Roadmap](#roadmap)
- [License](#license)

## The problem

Cross-border contract workers are paid late, in cash, or through platforms that hold their money and
can freeze it. They have no provable income, so they cannot access credit. Two failures, one cause:
the platform sits between the worker and their money.

## How it works

1. **Lock.** The client creates a project and Serio creates a hold invoice on the worker's node. The
   client pays it. Funds are held inside the payment channel, not in Serio's account.
2. **Deliver.** The worker sees the invoice reach `Received` before starting. The money is already
   committed and cannot be spent by the coordinator.
3. **Release.** Approval reveals the sealed preimage and settles the payment to the worker's own
   wallet. Rejection cancels the invoice and returns the funds.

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

After settlement, the worker can issue an **income credential**: a canonical JSON statement signed
with ed25519 over its SHA-256 digest. A lender verifies it from a public link without seeing
individual payments.

## Why Fiber

| Requirement | Why not the alternative |
|---|---|
| Per-milestone micro-escrow | Card rails charge a fixed fee per payout; EVM charges a transaction per escrow |
| Private payouts | Public chains publish every salary; ZK payroll needs an extra stack |
| Worker holds the funds | A platform balance is what workers get burned by |
| Instant release | Batch payroll is why workers wait 30 days |
| Portable credential | A database record dies when the worker leaves the platform |

Measured on testnet (v0.10.1): 100/100 escrows, lock p95 **304 ms**, settle p95 **235 ms**, refund
median **284 ms**, fee **0.1%**. Full report: [internal/spike-p0.md](internal/spike-p0.md).

## Architecture

```mermaid
flowchart LR
  U[Browser] -->|HTTPS| W[Next.js on Cloudflare]
  W -->|/api proxy| A[Hono API]
  A -->|Drizzle| N[(Neon Postgres)]
  A -->|JSON-RPC| C[fnn client]
  C -->|P2P| R[fnn relay]
  R -->|P2P| K[fnn worker]
  C & K -->|funding / close| L[CKB testnet]
```

- **Web** — Next.js 16, React 19, Tailwind v4, canvas scene, SSE client.
- **API** — Hono on Node, escrow state machine, sealed preimages, indexer, SSE.
- **Database** — Postgres (Neon in production, PGlite for offline dev and tests).
- **Fiber** — three `fnn` v0.10.1 nodes: client, relay, worker.
- **Contracts** — none custom. Fiber's `FundingLock` / `CommitmentLock` secure the channels.

More: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · API contract: [internal/api.md](internal/api.md).

## Repository

```
apps/web          Next.js frontend (landing, onboarding, dashboard, deal room, income, claim, verify)
apps/api          Hono API, escrow engine, indexer, SSE
packages/db       Postgres schema + Drizzle (Neon / PGlite)
packages/shared   canonical JSON, SHA-256, ed25519, amount helpers
infra/fiber       three-node testnet runtime, spike scripts, configs
scripts           restart, UI e2e, Cloudflare deploy
internal          product, architecture, research, deploy, handoff docs
docs              public architecture and API notes
```

## Local development

Prerequisites: Node 22+, `fnn` v0.10.1 and `ckb-cli` (the Fiber installer provides both), testnet
CKB for the three node addresses.

```bash
npm install

# three Fiber nodes (see infra/fiber/README.md)
infra/fiber/scripts/run-node.sh client
infra/fiber/scripts/run-node.sh relay
infra/fiber/scripts/run-node.sh worker

# build + start API (:8787) and web (:3000), verify both
npm run restart
```

`API_ORIGIN` defaults to `http://127.0.0.1:8787` for the web proxy. `DATABASE_URL` switches the API
from PGlite to Postgres/Neon; without it, a local PGlite directory is used.

> `next start` serves a fixed build. Always restart after a build — `npm run restart` does both and
> checks `/health` and `/api/health`.

## Verification

```bash
npm run api:test   # escrow, refund, credential, claim — real testnet payments
npm run ui:test    # Playwright: dashboard, deal room, SSE, verify, claim
```

Latest runs: API e2e **PASS**, UI e2e **PASS** with **0 console errors**, and the same API e2e was
run against **Neon** (not PGlite) and passed. Details: [internal/integration-report.md](internal/integration-report.md).

## Deployment

- **Database** — Neon Postgres 17, pooled connection, schema created on boot.
- **API + Fiber nodes** — one container with the API and three `fnn` processes on localhost.
- **Web** — OpenNext on Cloudflare Workers; same-origin `/api` proxy to `API_ORIGIN`.

Runbook: [internal/deploy.md](internal/deploy.md).

## Security

- **Trust-minimised, not trustless.** The coordinator holds the preimage and decides release. It
  cannot spend the funds, and a timeout returns them, but it is not eliminated.
- **Sealed preimages.** AES-256-GCM at rest; unsealed only inside the approve handler.
- **Receiver invoice is the source of truth.** The payer status can lag about one second.
- **Auth.** `/v1/dev/session` is a development seam; passkey/WebAuthn replaces it before public use.
- **No custom contracts.** Fiber's audited scripts secure the channels.
- **Fiat off-ramp** is a licensed partner in production; not in the MVP.
- **Testnet only.** No real value.

## Roadmap

1. Passkey auth and scoped wallet sessions.
2. Worker-owned node or browser node (no coordinator-hosted key material).
3. Multi-asset escrows (RUSD) and atomic FX.
4. Credential anchoring in a CKB cell; lender SDK.
5. Off-ramp partners and corridor expansion in Southeast Asia.

## License

**Proprietary — all rights reserved. Not open source.** See [LICENSE](LICENSE). Access does not
grant a license. Named hackathon judges may be granted temporary evaluation access in writing.
