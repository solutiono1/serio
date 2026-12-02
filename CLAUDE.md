@AGENTS.md

# Serio — pinned context

Non-custodial escrow + instant payouts + portable income credential for cross-border contract work.
CKB / Fiber. Beachhead: Southeast Asia. Hackathon: Dec 4–18, 2026.

## Pinned versions

| | |
|---|---|
| Node | 22+ |
| Next.js | 16.x (never 14 — EOL + CVE) |
| React | 19.x |
| Tailwind | v4 (CSS-first, no `tailwind.config.js`) |
| TypeScript | 5.x strict |
| Drizzle | latest |
| fnn | v0.10.1 (evaluate v0.11.0-rc2 for LSP) |

## Repo layout (target)

```
apps/web          Next.js 16 frontend
apps/api          Hono API + escrow engine
apps/indexer      Fiber events → Postgres + schedulers
packages/db       Drizzle schema + migrations
packages/shared   types, canonical JSON, credential signing
infra/fiber       docker-compose + node configs
internal/         product + research + ops docs (read at session start)
```

## Rules

1. No mocks in the money path; label everything else.
2. Never say trustless; Serio is trust-minimised.
3. Verify Fiber RPC surfaces before use; never guess fields.
4. Idempotency + audit event on every mutation.
5. Money is integer minor units; no floats across boundaries.
6. Passkey-first auth; wallet optional; no seed phrase in default flow.
7. UI follows `internal/design.md`; no gradients/glows/rounded cards.
8. Update `internal/status-and-handoff.md` before ending any session.

## Current phase

See `internal/status-and-handoff.md`. Do not start a phase the plan hasn't gated.
