# SERIO — Status & Handoff

> Every agent appends here at the end of a session. Newest entry at the top.
> Never delete. Keep it factual: what changed, what works, what is broken, what is next.

## Current

- **Phase:** P0 complete -> P1 backend
- **Branch:** none
- **Hosted:** none
- **Blockers:** screenshot audit needs browser libs; CKBoost registration + faucet pending
- **Next action:** P1 backend scaffold (Hono + Postgres + escrow engine)

## Session log

### 2026-12-02 — P0 Fiber spike PASSED (agent)
- Topology: 3 fnn v0.10.1 nodes (client/relay/worker) on CKB testnet, both channels ChannelReady,
  400 CKB routable end to end. Faucet 10,000 CKB per node.
- Proven: hold invoice -> Received -> settle -> Paid; 100/100 escrows, 0 failures.
- Latency: lock median 181-260ms (p95 263-304ms); settle median 126-128ms (p95 187-235ms);
  e2e median 385ms; refund 5/5, median 284ms with exact balance restore.
- Ops: relay kill/restart recovered both channels with balances intact; post-restart payment
  held 69ms, settled 122ms, Success.
- Findings: hash_algorithm must be sha256 (default fails with "Hash mismatch"); cancel_invoice
  works on Received hold invoices; receiver invoice is the state source of truth; list_channels
  needs params:[{}]; auto-accept did not contribute CKB; fee 0.1%.
- Report: `internal/spike-p0.md`; raw: `internal/spike/*.json`.
- Next: P1 backend scaffold (Hono + Postgres + escrow engine) against this primitive.

### 2026-12-02 — Long-scroll landing (agent)
- Done: fixed header (shrink, hide-on-down, progress line, underline hovers);
  hero with 3-stage control strip driving the canvas; stack band; sticky statement with
  word-by-word reveal + progress rule; scroll-driven 3-stage workflow with a live deal card
  and stamp; ledger table + receipt + static figures; comparison; closing; dark footer with
  uppercase SERIO lockup.
- Fixed: stat counters showed 0 off-screen (now static, no fake zeros); Release stage repeated
  "Release" (now Fee); active stage tab was a black bar (now mist + signal rule); statement
  wrapped one word per line (ch unit resolved against 16px parent, now 900px); footer i-dot
  read as a stray ball (uppercase lockup + square mark).
- Verified: build green; Firefox screenshots at 1440 and 390; page copy ≈150 words.
- Evidence: `internal/refs/landing-*.png`.
- Next: mobile menu/a11y pass, then Phase 2 passkey spike.

### 2026-12-02 — Phase 1 visual audit (agent)
- Done: re-balanced hero (center), capped scene at 640px, added vault box + coin stack +
  dotted route; scene now reads "locked -> paid" at rest. Ran Firefox screenshots at 1440 and 390.
- Bug found + fixed: production server was serving a stale build after `next build`, so the page
  rendered unstyled with old markup. Lesson: always restart `next start` after a rebuild.
- Evidence: `internal/refs/landing-desktop.png`, `landing-mobile.png`, `landing-scene.png`.
- Verified: landing = 68 words; build green; prod `/` 200.
- Next: Phase 2 passkey/wallet spike.

### 2026-12-02 — Phase 1: landing page shipped (agent)
- Done: npm-workspaces monorepo; `apps/web` on Next 16.4.6 + React 19 + Tailwind v4;
  DM Sans + Geist Mono via `next/font`; design tokens + paper texture; raised-slab buttons;
  poster landing (68 words); isometric ledger canvas (lock -> coin travel -> paid, hover readout,
  reduced-motion fallback); `/start` two-door shell; `/app` empty state; favicon; `.env.example`.
- Verified: `npm run build` green; `/`, `/start`, `/app` return 200; landing text = 68 words.
- Blocked: headless Chromium missing `libnspr4`; screenshot audit pending.
- Next: mobile + reduced-motion audit; then Phase 2 passkey spike.

### 2026-12-02 — Landing law + design references (agent)
- Done: wrote `internal/landing.md` (text budget, wireframe, final copy, motion, edit checklist)
  and `internal/design-references.md` (moodboard index with 3 slots for pending links).
  Appended landing rule to `design.md`. Landing copy in `prd.md` §7 superseded.
- Blocked: the user-supplied URL `https://designs.here` is not valid; awaiting real links.
- Next: paste reference URLs into `design-references.md`; then run P0 spike in Build mode.

### 2026-12-02 — Research + planning (agent)
- Completed: hackathon analysis, Fiber docs, showcase gaps, judge profiles, market data,
  complaint research, Dular field report, opportunity map, Float repo, Day One UI teardown.
- Produced: full doc set staged in `.opencode/plan/serio/`.
- Decided: D1–D12 in `decisions.md`.
- Not done: any code, any node, any registration.

### Not yet started
- P0 spike: 2–3 nodes, hold invoice, release/refund, latency.
- CKBoost registration.
- Testnet faucet (multiple addresses).
- Domain.

## Tooling notes

- **Screenshots:** `npm run shots` (from repo root) renders hero, statement, workflow, ledger,
  footer and mobile into `internal/refs/`. Uses Playwright **Firefox** because headless Chromium
  cannot launch here: `libnspr4.so` / `libnss3.so` are missing from the system and there is no sudo.
  The Firefox binary lives in `/home/solution/.cache/ms-playwright/firefox-1572/firefox/firefox`;
  override with `SERIO_FIREFOX`.
- **Never** burn time installing Chromium deps. Firefox is the audit path.
- Server: `npm run build && npm start` (web on :3000). Restart `next start` after every rebuild or
  you will serve a stale build with dead CSS chunk names (this happened once).

## Runbook (target)

```bash
# web
cd apps/web && npm install && npm run dev       # :3000
# api
cd apps/api && npm install && npm run dev       # :8787
# db
npm run db:migrate
# nodes (local)
docker compose -f infra/fiber/docker-compose.yml up
```

## Environment

| Var | Where | Notes |
|---|---|---|
| `DATABASE_URL` | api, indexer | Railway Postgres |
| `SESSION_SECRET` | api | 32+ bytes |
| `FIBER_RPC_CLIENT` | api | private URL |
| `FIBER_RPC_WORKER` | api | private URL |
| `FIBER_SECRET_KEY_PASSWORD` | fnn nodes | decrypt node key |
| `CREDENTIAL_SIGNING_KEY` | api | ed25519 |
| `ISSUER_PUBKEY` | web | public verification |

## Handoff checklist (every session)

- [ ] `status-and-handoff.md` updated (top entry).
- [ ] New decisions appended to `decisions.md`.
- [ ] Any changed contract/schema documented in `architecture.md`.
- [ ] Demo flow still passes end-to-end, or the break is written down.
- [ ] No secrets committed.

## Move from staging (first Build action)

```bash
mkdir -p /home/solution/serio
cp -r /home/solution/.opencode/plan/serio/* /home/solution/serio/
# then restructure:
# serio/AGENTS.md, serio/CLAUDE.md, serio/README.md at root
# serio/internal/*.md already in place
```
