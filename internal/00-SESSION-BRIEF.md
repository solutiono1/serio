# SERIO — Session Brief (READ THIS FIRST, EVERY AGENT, EVERY SESSION)

> Canonical context. Every agent reads, in order:
> 1. `internal/00-SESSION-BRIEF.md` (this file)
> 2. `internal/status-and-handoff.md`
> 3. The task doc (`architecture.md`, `prd.md`, `fiber-integration.md`, `design.md`)
> Then append to `status-and-handoff.md` and `decisions.md` at every phase gate.

## 1. What Serio is

**Serio is escrow that the platform cannot hold.**

A non-custodial escrow and instant payout rail for cross-border contract work. A client locks
the project budget in a Fiber hold invoice **before** work starts. The freelancer can verify the
money is committed. On milestone approval it releases instantly to the freelancer's own wallet.
The platform coordinates; it never holds the funds.

**Second act (the moat):** every settled payment becomes a portable, private **income credential**
the worker owns — underwriting data for the underbanked. Lenders verify aggregate earnings without
seeing individual payments.

**Pitch:** *Escrow the platform can't hold. Paid on delivery. Proven forever.*

Sector: fintech → payments → contract-work payouts.
Niche: cross-border freelancers and outsourcing agencies in Southeast Asia.
**Not DeFi.** No lending, borrowing, collateral, or yield in the product.

## 2. The hackathon

- "Show Me the Use Case: Fiber Network Product Hackathon" (Nervos / CKB).
- **Dec 4–18, 2026. Submit by Dec 18, 23:59 UTC. No extensions.**
- **$20,000:** $6.5k / $4k / $3k / $2k / $1k + five $500 commendations + $1k Best Team.
- Rules: new project only; **user-facing product only (infrastructure ineligible)**; code may be
  closed but privately available to judges; plagiarism = DQ; submissions via CKBoost.
- Deliverables: summary; audience + market research + PMF + acquisition; team; **hosted UI**;
  **video**; technical breakdown of Fiber usage; roadmap + GTM; AI allowance claim.
- Judging (9, **no novelty criterion**): completeness, UX, Fiber relevance, technical soundness,
  friendliness, market viability, docs, usefulness, potential.
- Judges: chenyukang, Hanssen, RetricSu, quake, zhangsoledad, xjd + BlockDev / MDI / BRI Ventures.

## 3. Why this idea (full evidence in `research.md`)

1. Fiber's #1 problem is a killer app, not protocol. Quake: ecosystem + killer app remain.
   RetricSu: build "anything generating real cash flow on Fiber."
2. The judges' own Aug 2026 opportunity map kills x402 / paid-API / generic metered payments as
   commodities ("reuse now"). Do not rebuild them.
3. Privacy is Fiber's non-commodity property; the Fiber status post names public salaries and
   public merchant revenue as "not okay."
4. Validated and funded: Toku + Aleo launched private stablecoin payroll Jan 2026. CEO:
   "Every CFO gets excited about stablecoins until they realize payroll would be public."
5. Judges are SEA fintech VCs: MDI (Telkom; NIUM, Xendit, Kredivo, Akulaku), BRI (financial
   inclusion, 280M underbanked Indonesians). They fund payouts + credit, not dev tools.
6. Real complaints: ① merchant fund freezes ② cross-border freelancer payouts (Deel/Upwork/
   Fiverr holding funds) ③ remittances ④ EWA ⑤ creators/micropayments.
7. Dular field report (30 users): "Users don't want a wallet. They want a loop." Money is in
   cash-out, merchant flow, and credit on the payment graph. Offline receiver is the #1 killer.
8. Market shape: the moat is compliance, FX, last-mile payout; the chain is a commodity.
   Winner looks like **Wise with stablecoin settlement**.

**Conclusion:** build the payout rail where Fiber is structurally required — many tiny, private,
conditional payments — and use it to create the income record the underbanked lack.

## 4. Product summary

Roles: **Client** (posts, funds, approves) · **Worker** (delivers, gets paid, builds proof) ·
**Coordinator** (Serio: holds preimage, cannot spend) · **Lender** (verifies proof, Phase 2).

Core flow:
1. Client creates project + milestones.
2. Serio creates a hold invoice on the worker's node.
3. Client pays. Funds held **in the channel**, not in Serio's account.
4. Worker sees "funds locked" before starting.
5. Worker delivers; client approves (or timeout/dispute rule).
6. Serio reveals preimage → instant settlement to worker.
7. Rejection → invoice cancelled → funds return.
8. After N payouts, worker mints an income credential.

Why Fiber (load-bearing):
| Need | Why not the alternative |
|---|---|
| Per-milestone micro-escrow | Cards charge fixed fee per payout; EVM charges a tx per escrow |
| Private payouts | Public chains publish salaries; ZK payroll needs an extra stack |
| Worker holds funds | A platform balance is what workers get burned by |
| Instant release | Batch payroll is why workers wait 30 days |
| Portable credential | A DB record dies when the worker leaves the platform |

Honest limits:
- **Trust-minimised, not trustless.** The preimage holder decides release; Fiber has no arbitrary
  script conditions inside a channel yet. Funds sit in the protocol, not the platform's balance
  sheet, with a timeout — but the coordinator is not eliminated.
- **Offline receivers** are the real operational problem. Hosted LSP landed in `v0.11.0-rc2`
  (Dec 2, 2026); needs testing. MVP keeps worker nodes online.
- **Fiat off-ramp** is a licensed partner in production; mocked and labelled in MVP.

## 5. Decisions already made

| # | Decision | Rationale |
|---|---|---|
| D1 | Name **Serio** | Serious money; no crypto connotation |
| D2 | Escrow + instant payouts + income credential | Evidence §3 |
| D3 | Beachhead SEA freelancers / outsourcing agencies | Judges, Dular, remittance density |
| D4 | Lead pain = custody/fund freezes, not speed | Deel/Upwork/Fiverr complaints |
| D5 | Privacy is a feature, not the lead | Fiber's need, but workers complain about access |
| D6 | UI ref = Day One `day-one-bvetf.sprites.app` | Paper/ink/mono/raised motion; anti-slop |
| D7 | Stack: Next.js 16 + Hono + Postgres + Drizzle + Railway | Float's proven architecture; user chose Railway |
| D8 | 3 `fnn` nodes (client, relay, worker) on Railway | Guaranteed liquidity, multi-hop, no public LSP |
| D9 | No custom contracts in MVP | Fiber FundingLock/CommitmentLock suffice |
| D10 | Off-ramp Phase 2, labelled mock | Licensed partner needed |
| D11 | Auth: passkey-first, wallet-optional | Non-custodial, no seed phrase; JoyID/CCC |
| D12 | Docs staged in `.opencode/plan/serio/` until Build | Plan mode restricts writes |

Full ADR log: `internal/decisions.md`.

## 6. What Float contributes

`github.com/winsznx/float` — chain-abstracted social money layer (Particle EIP-7702, Magic,
Arbitrum, Next.js 16, tRPC, Hono, Postgres). Full map in `architecture.md` §Float.

1. Onboarding: email → wallet provisioning, identity resolution, AuthGuard.
2. Claim links: `/claim/[token]`, `/settle/[token]`, `/witness/[token]` — recipients without accounts.
3. Leash: capped, expiring, revocable spending key → escrow funding authorisation.
4. Pledge: staked commitment with a witness → milestone state machine.
5. API/DB: tRPC/Hono + Postgres + Drizzle + indexer + cron schedulers.
6. `prove-*.mjs` scripts → Serio escrow/release/refund evidence.
7. Doc discipline: AGENTS/CLAUDE/HANDOFF/DATA_CONTRACTS/AGENT_PROGRESS — adopted verbatim.
8. UI components: TopBar, ActivityFeed, AmountInput, ConfirmationCard, ErrorNote, GrainOverlay, ModePill.

Does not transfer: Arbitrum, Particle, EIP-7702, USDC, the four modes. Serio is CKB/Fiber.

## 7. Current state

- Research: complete (`research.md`).
- Architecture: drafted (`architecture.md`).
- PRD: drafted (`prd.md`).
- Code: not started.
- Spike (nodes, hold invoice, release/refund, timed): not started — **first build action**.
- CKBoost registration + faucet: **user action, do today**.

## 8. Open questions

1. WebAuthn PRF reliability for passkey-derived CKB keys? Fallback: encrypted server key + recovery.
2. Does `v0.11.0-rc2` hosted LSP work on Railway private networking, or stay on `v0.10.1`?
3. Who holds the preimage in MVP — Serio or the client? Default: Serio + signed client approval.
4. Credential issuer: client or Serio? Default: client signs, Serio attests.
5. Indonesia domestic crypto-payment restrictions — confirm off-ramp partner model before GTM claims.

## 9. Doc map

```
AGENTS.md                      read-first contract
CLAUDE.md                      pinned context for Claude agents
README.md                      human quickstart
internal/00-SESSION-BRIEF.md   this file — canonical
internal/plan.md               thesis, scope, phases, timeline, kill conditions
internal/prd.md                personas, flows, screens, requirements, copy
internal/architecture.md       diagrams, stack, data model, state machines, API
internal/decisions.md          append-only ADR log
internal/status-and-handoff.md current phase, done/next/blockers, runbook
internal/design.md             tokens, typography, motion, UI teardown
internal/research.md           hackathon, judges, market, complaints, comps
internal/fiber-integration.md  RPC, hold invoices, nodes, LSP, testnet
internal/security.md           threat model, trust model, disclosures
internal/submission.md         deliverables checklist + video script + rubric map
agent/claude.md                agent operating protocol
```

**Update protocol:** every agent appends to `status-and-handoff.md` at session end and adds new
decisions to `decisions.md`. Never delete history; mark superseded entries.
