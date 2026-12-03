# SERIO — Build Plan & Audit Log

> Step-by-step execution plan. Every phase has an **audit gate**: do not start the next phase
> until the gate passes. Append results to the Audit Log at the bottom.

Status: `P0–P5 PASS` (CKB anchor in P5 still optional) · `P1–P3 frontend PASS, wired to the real
API` · `P6 ship next`

---

## Phase 0 — Foundation (today)

- [x] Move docs from `.opencode/plan/serio` to `/serio`
- [x] Create repo layout (`apps/web`, `packages/*`, `infra/*` as needed)
- [x] Root `package.json` + npm workspaces
- [ ] Git init + first commit
- [ ] `.env.example` with blank values
- [ ] `README` run instructions verified

**Gate:** `npm install && npm run build` green from a clean checkout.

## Phase 1 — Landing page (poster law)

- [x] Design tokens + paper texture + DM Sans / Geist Mono
- [x] Raised-slab buttons (press 5px, 400ms `cubic-bezier(.75,0,.1,.99)`)
- [x] Hero: H1 + 6-word sub + 2 CTAs (≤18 words above fold)
- [x] Isometric ledger canvas: lock → coin travels → released, hover readout
- [x] Three-step band, one proof line, minimal footer (≤70 words total)
- [x] Mobile 390px pass (layout)
- [x] `prefers-reduced-motion` pass (canvas + buttons)
- [x] Long scroll: header, statement, workflow, ledger, compare, closing, footer
- [x] Copy audit against `internal/landing.md`

**Gate:** a stranger says "it's escrow for freelancers that can't be frozen" in 5 seconds.

## Phase 2 — Onboarding shell

- [x] `/start` two doors: create identity / connect wallet
- [x] Passkey creation flow (WebAuthn PRF spike)
- [x] Wallet connect (JoyID/CCC) spike
- [x] Session + redirect to `/app`
- [x] Error/empty states

**Gate:** a new user reaches `/app` in under 30 seconds without installing anything.

## Phase 3 — App shell + dashboard

- [x] `/app` dashboard: balance, locked, incoming, deals, activity
- [x] `/app/new` project + milestones form
- [x] `/app/deal/[id]` deal room
- [x] `/app/income` income proof
- [x] `/verify/[id]` public verification
- [x] `/claim/[token]` claim flow
- [x] Empty/loading/error states for every screen

**Gate:** every screen works at 390px and 1440px with real API data.
**PASS (2026-12-03).** Every screen listed above now calls the real API (`internal/api.md`) —
no `localStorage` deal store, no client-only session. Verified end to end against the live API
and both Fiber nodes: create a project → fund → pay (sandbox) → deliver → approve → released,
watched live over the real SSE stream, then issue a credential and verify it publicly. See
`status-and-handoff.md`, 2026-12-03 entry, for the full verification log.

## Phase 4 — Backend + Fiber (P0 spike first)

- [x] **Spike:** 3 `fnn` nodes on testnet, channels open, hold invoice paid
- [x] Release with preimage; refund via cancel; measure latency
- [x] 100 escrows at 1 CKB: 100/100, lock p95 304ms, settle p95 235ms
- [x] Node restart mid-escrow: channels recovered, balances intact
- [x] API: Hono + PGlite/Drizzle scaffold
- [x] Escrow engine + state machine + sealed preimages
- [x] Indexer (receiver-invoice sync) + SSE
- [x] SSE live escrow state

**Gate:** 20/20 demo runs pass end-to-end; ≥98% payment success.

## Phase 5 — Credential + claim

- [x] Canonical JSON + ed25519 signing
- [x] Credential issuance (Serio-signed MVP)
- [x] Public verify endpoint (page with Claude)
- [x] Claim token + redeem
- [ ] Optional CKB anchor (only if time)

**Gate:** credential verifies correctly and a tampered credential fails.

## Phase 6 — Ship

- [ ] Deploy web + api + indexer + nodes on Railway
- [ ] Custom domain + TLS
- [ ] Seeded demo account (labelled)
- [ ] Record 3-min video per `submission.md`
- [ ] Write submission docs (summary, market, technical, roadmap)
- [ ] CKBoost submission before Dec 18, 12:00 UTC

**Gate:** judge can click through the full flow in under 60 seconds.

---

## Audit checklist (run at every gate)

- [ ] `npm run shots` after every UI change; open `internal/refs/landing-hero.png` and `landing-mobile.png`

**Money path**
- [ ] No mocks; every balance/escrow/release/refund is real or labelled
- [ ] Idempotency on every mutation
- [ ] Preimage sealed; never in client bundle
- [ ] Refund/timeout path exists beside release
- [ ] Audit event written on every transition

**UI**
- [ ] Text budget respected (≤70 words on landing)
- [ ] No crypto jargon in primary copy
- [ ] 390px + 1440px
- [ ] `prefers-reduced-motion`
- [ ] No layout shift on live updates
- [ ] Keyboard navigable; focus visible

**Code**
- [ ] `npm run build` green
- [ ] TypeScript strict, no `any` in exported surfaces
- [ ] No secrets committed
- [ ] Every Fiber RPC verified against docs/types

**Docs**
- [ ] `status-and-handoff.md` updated
- [ ] `decisions.md` updated
- [ ] `architecture.md` updated if the system changed

---

## Audit Log

| Date | Phase | Result | Notes |
|---|---|---|---|
| 2026-12-02 | P0 | pass | Docs moved to `/serio`; npm workspaces; build green |
| 2026-12-02 | P1 | pass | Long-scroll landing; sticky statement + workflow; ledger; dark footer; build green |
| 2026-12-02 | P0 | **PASS** | 3 nodes, 100/100 escrows, 126ms settle, 284ms refund, restart-safe |
| 2026-12-02 | P1–P3 | **PASS** | API + escrow + credential + claim; e2e green; typecheck clean |
| 2026-12-02 | P2/P3 | partial | Onboarding + app screens built frontend-only; gate needs real API data (Phase 4) |

---

## Backlog (do not start before Phase 6)

RUSD escrows · CKB credential anchor · email notifications · batch release · off-ramp partner ·
dispute arbitration · marketplace discovery · lending API · mobile PWA install · dark mode.
