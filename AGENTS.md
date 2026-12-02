# AGENTS.md — Serio

This repository is **Serio**: non-custodial escrow + instant payouts + portable income
credentials for cross-border contract work, built on Nervos CKB / Fiber.

## Read first

1. `internal/00-SESSION-BRIEF.md` — canonical product + evidence + decisions
2. `internal/status-and-handoff.md` — current phase, blockers, next action
3. `internal/agent/claude.md` — binding operating protocol

## Hard rules

- **No mocks in the money path.** Testnet payments are real.
- **Never claim trustless.** Read `internal/security.md`.
- **Verify every Fiber RPC call** against `fiber.world/docs` or installed types.
- **Idempotency on every mutation.**
- **Update `status-and-handoff.md` and `decisions.md` at every session end.**

## Doc map

```
internal/00-SESSION-BRIEF.md   canonical context
internal/plan.md               scope, phases, kill conditions
internal/prd.md                personas, screens, requirements
internal/architecture.md       diagrams, data model, state machine, API
internal/decisions.md          append-only ADRs
internal/status-and-handoff.md session log + runbook
internal/design.md             tokens, motion, UI reference
internal/research.md           market, judges, complaints, comps
internal/fiber-integration.md  RPC, nodes, hold invoices, testnet
internal/security.md           threat model + disclosures
internal/submission.md         hackathon deliverables + video script
```

## Stack

Next.js 16 · React 19 · Tailwind v4 · Hono (Node 22) · Postgres + Drizzle · 3 `fnn` nodes ·
Railway. See `internal/architecture.md`.
