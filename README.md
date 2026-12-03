<p align="center">
  <img src="docs/screens/landing.png" width="100%" alt="Serio — escrow that can't be frozen" />
</p>

<h1 align="center">Serio</h1>

<p align="center"><strong>Escrow that can't be frozen. Payouts in 130 ms. Income proof you own.</strong></p>

<p align="center">
  Non-custodial escrow and instant payout rail for cross-border contract work, built on Nervos CKB Fiber.
</p>

<p align="center">
  <a href="https://serio.iamsolution.dev">Live app</a> ·
  <a href="https://api-production-d4df842c.up.railway.app/health">API health</a> ·
  <a href="docs/ARCHITECTURE.md">Architecture</a> ·
  <a href="internal/api.md">API reference</a>
</p>

> Every screenshot in this README is from the deployed app against live Fiber nodes and Neon Postgres. No mock data, no mockups. CKB testnet — no real value at risk.

---

## The problem

Cross-border contract workers get paid late, in cash, or through platforms that hold their money and can freeze it. They have no provable income, so they can't access credit. Two failures, one cause: the platform sits between the worker and their money.

Card rails charge a fixed fee per payout, so paying per milestone is uneconomic. Public chains publish every salary. Payroll databases produce records the worker doesn't own and can't take anywhere.

## What it does

**Before work starts**, the client locks the budget in a Fiber hold invoice. The money sits in the channel, not on Serio's balance sheet. The worker sees the funds are committed before touching a keyboard.

**On approval**, one click reveals the sealed preimage and settles to the worker's own wallet. Rejection cancels the invoice and returns every satoshi. Settlement time: about 130 ms.

**After settlement**, each payment feeds a canonical, ed25519-signed income credential. A lender — or the worker themselves — verifies totals and period from a public link. Individual payments are never exposed.

## How it works

```
Client creates project → Serio creates hold invoice on worker node → Client pays
→ HTLC held in channel → Worker delivers → Client approves
→ preimage revealed → invoice settled → credential updated
```

The receiver invoice decides state. The payer status is a receipt, never the trigger.

**Atomic FX swap**: two hold invoices, one payment hash, one sealed preimage. Neither leg can be taken alone. Settlement is refused until both legs are funded.

**Credential anchoring**: the issuer writes a SHA-256 digest of the payload, signature and key into a CKB data cell. The public verify page reads the chain and links to the explorer. The lender SDK verifies a credential document or URL and applies a floor/recency policy.

## Evidence

Measured on CKB testnet with `fnn v0.10.1`, three nodes and two channels:

| | |
|---|---|
| Escrows | **100/100** |
| Lock latency (send → held) | median **181–260 ms**, p95 **304 ms** |
| Settle latency | median **126–128 ms**, p95 **235 ms** |
| End-to-end | median **385 ms** |
| Refund (cancel a held invoice) | **5/5**, median **284 ms** |
| Relay restart | channels recovered, payment after restart passed |
| Anchor committed | `0x1ee0a5ce89b088a0ef37fb2bff05c12b2b81a62420f7c568d46708be7b3b8c6b` |

```bash
npm run api:test          # escrow, refund, credential, claim
npm run api:test:all      # + passkeys, worker nodes, FX, corridors
npm run ui:test           # Playwright: dashboard, deal room, SSE, verify, claim, payouts, swap
npm run lender:test       # lender SDK against a live credential link
```

All suites **PASS**. UI e2e **PASS** with **0 console errors**. Same API e2e ran against **Neon Postgres** and passed.

## Product

<p align="center">
  <img src="docs/screens/dashboard.png" width="49%" alt="Dashboard" />
  <img src="docs/screens/deal-room.png" width="49%" alt="Deal room" />
</p>

<p align="center">
  <sub>Dashboard — balance, locked, incoming, deal list &nbsp;·&nbsp; Deal room — fund, pay, deliver, approve, reject with live SSE state</sub>
</p>

<p align="center">
  <img src="docs/screens/income.png" width="49%" alt="Income proof" />
  <img src="docs/screens/verify.png" width="49%" alt="Public verification" />
</p>

<p align="center">
  <sub>Income — issue ed25519 credential, generate claim link &nbsp;·&nbsp; Verify — public, no account, shows chain anchor</sub>
</p>

<p align="center">
  <img src="docs/screens/swap.png" width="49%" alt="Atomic swap" />
  <img src="docs/screens/payouts.png" width="49%" alt="Cash out" />
</p>

<p align="center">
  <sub>Swap — two-leg atomic CKB↔RUSD &nbsp;·&nbsp; Payouts — corridor quotes for PH, VN, ID</sub>
</p>

<p align="center">
  <img src="docs/screens/claim.png" width="49%" alt="Claim link" />
  <img src="docs/screens/landing-mobile.png" width="49%" alt="Landing mobile" />
</p>

<p align="center">
  <sub>Claim — single-use link, passkey or handle &nbsp;·&nbsp; Mobile 390px</sub>
</p>

## Security model and limits

**Trust-minimised, not trustless.** The coordinator holds the preimage and decides when to release. It cannot spend the funds — only reveal or discard the secret — and a timeout returns them, but it is not eliminated from the trust model.

- **Passkeys.** Registration and login are real WebAuthn ceremonies. The API stores the COSE key and verifies every assertion signature. Sessions are scoped, listable, and revocable. `/v1/dev/session` is disabled in production.
- **Sealed preimages.** AES-256-GCM at rest; unsealed only inside the approve handler.
- **Worker nodes.** Registration is worker-only; an unreachable node fails closed with a 502, never silently falls back.
- **No custom contracts.** Fiber's audited `FundingLock` / `CommitmentLock` scripts secure the channels. The credential anchor is a data cell, not a contract.
- **RUSD.** Invoice creation works; settlement needs RUSD channel liquidity. The current testnet channels carry CKB only.
- **FX.** Indicative operator rates, not an oracle. A production swap needs a rate source and a maker with inventory.
- **Off-ramp.** Sandbox adapter only; a licensed partner plugs into `PayoutAdapter` in production.
- **Testnet only.** No real value at risk in this build.

## Architecture

```
Browser → Cloudflare Workers (OpenNext) → /api proxy → Hono API (Railway)
                                                              ↓
                                               Neon Postgres (Drizzle)
                                               fnn client :8227
                                               fnn worker :8247
                                               fnn relay  :8237
                                               optional: worker-owned fnn
```

Full diagram and data model: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Endpoint contract: [internal/api.md](internal/api.md).

## Stack

| | |
|---|---|
| Web | Next.js 16, React 19, Tailwind v4 |
| API | Hono on Node 22 |
| Data | Postgres + Drizzle (Neon; PGlite for local dev and tests) |
| Payments | Nervos CKB Fiber v0.10.1, hold invoices, UDT invoices |
| Identity | WebAuthn passkeys, ed25519 credentials, canonical JSON |
| FX | Two-leg hold-invoice swap, one payment hash |
| Deploy | Cloudflare Workers, Railway, Neon |
| Tests | `tsx` e2e against testnet, Playwright Firefox |

## Repo

```
apps/web              landing, onboarding, dashboard, deal room, swap, payouts, income, claim, verify
apps/api              Hono API, escrow engine, FX, corridors, anchoring, indexer, SSE
packages/db           Drizzle schema; Neon and PGlite drivers
packages/shared       canonical JSON, SHA-256, ed25519, assets, amount helpers
packages/lender-sdk   credential verification and policy checks for lenders
infra/fiber           three-node testnet runtime, configs
scripts               restart, UI e2e, Cloudflare deploy, credential anchoring
docs                  architecture and screenshots
internal              product, research, security, deployment, handoff
```

## Run it

Requires Node 22+, `fnn` v0.10.1, `ckb-cli`, and testnet CKB for three node addresses.

```bash
npm install

# start three Fiber nodes
infra/fiber/scripts/run-node.sh client
infra/fiber/scripts/run-node.sh relay
infra/fiber/scripts/run-node.sh worker

# build + start API (:8787) and web (:3000)
npm run restart
```

`API_ORIGIN` defaults to `http://127.0.0.1:8787`. Set `DATABASE_URL` for Postgres; without it the API uses a local PGlite directory.

## Deployment

| Layer | Where |
|---|---|
| Web | Cloudflare Workers via OpenNext — `serio.iamsolution.dev` |
| API + nodes | Railway — Hono API and three `fnn` processes on loopback |
| Database | Neon Postgres 17 — pooled connection |

The Railway container keeps the three nodes at their bootstrapped loopback ports; channel state survives redeploys. Node stores live on a Railway volume. `GET /health` reports database and both node identities.

Runbook: [internal/deploy.md](internal/deploy.md).

## License

Proprietary — all rights reserved. Not open source. See [LICENSE](LICENSE).
