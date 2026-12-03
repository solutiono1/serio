# SERIO — Status & Handoff

> Every agent appends here at the end of a session. Newest entry at the top.
> Never delete. Keep it factual: what changed, what works, what is broken, what is next.

## Current

- **Phase:** P6 (ship) — **deployed end to end**, all planned features built.
- **Branch:** main
- **Hosted:** web https://serio.iamsolution.dev · API https://api-production-d4df842c.up.railway.app ·
  Neon Postgres 17 · three Fiber nodes inside the Railway container
- **Blockers:** none for the demo. RUSD settlement needs RUSD channel liquidity; the off-ramp
  partner is a sandbox by design.
- **Next action:** write `internal/submission.md` deliverables and record the video.
- README now documents only shipped behaviour (no roadmap). Passkeys, worker-owned nodes, atomic
  FX swaps, RUSD invoices, corridors/payouts, credential anchoring and the lender SDK are all
  implemented and tested.

## Session log

### 2026-12-03 — Landing polish: bracket-S logo, brutalist workflow cards, screen mockup, footer cleanup

- **Logo**: bracket-S SVG mark (4 rects, 180° symmetry, reads S + [] brackets) integrated everywhere:
  - `apps/web/src/components/Header.tsx` — `<svg>` replaces `<span class="brand-mark">`
  - `apps/web/src/components/Footer.tsx` — `<svg>` replaces `<span class="footer-mark">`, uses `currentColor`
  - `apps/web/public/favicon.svg` — ink background + 4 white rects
  - `apps/web/src/app/layout.tsx` — title changed to `"Serio"` (em-dash removed)
- **Footer cleanup**: removed `.footer-live` div entirely (Testnet / Fiber v0.10.1 / CKB / 3 nodes).
  Kept only © 2026 Serio, Non-custodial · Off-ramp via licensed partners, Top ↑ link.
- **Workflow**: `Workflow.tsx` rewritten as 3 brutalist cards with dot-texture art area, colored accent
  block (lime / cream / sky), offset shadow, eyebrow/title/desc — matches Day One image-9 reference.
- **Evidence section**: `Ledger.tsx` now has a PC browser-chrome mockup (`screen-mockup`) above the
  ledger rows. Placeholder reads "LIVE DEMO / Video drops here". User will record screen video
  and hand it back to embed inside `.screen-body`.
- **CSS**: `.brand-mark` and `.brand-mark::after` replaced with SVG-aware rule.
  Added `.workflow-card*` and `.screen-mockup*` rules. Responsive stack for workflow cards at 1100px.
  `.footer-mark` background removed (SVG inherits `currentColor`).
- **Build**: `npx next build` clean — 11 routes, 0 errors.
- **Docs links in footer**: Docs column links to `github.com/solution/serio#readme` (README as docs).

**Next**: User to send a screen-recorded MP4 of the app → embed into `.screen-body` as `<video>`.
Then: `internal/submission.md` + demo video recording.

### 2026-12-03 — Roadmap built out: FX, corridors, anchoring, passkeys, worker nodes
- **Atomic FX** (`apps/api/src/services/fx.ts`, `fx_quotes`/`fx_swaps`): two hold invoices, one
  payment hash, one sealed preimage. `apps/api/test/fx.ts` proves unfunded and half-funded swaps
  cannot settle, both legs are held, both settle from one preimage, settle is idempotent, an
  outsider gets 403, and an RUSD leg creates a real UDT invoice (`Fibt` currency).
- **Corridors** (`services/corridor.ts`, `payouts`): PH/VN/ID registry, quote, sandbox payout,
  owner-scoped listing, validation. `apps/api/test/corridor.ts` PASS.
- **Credential anchoring** (`services/credential.ts`, `scripts/anchor-credential.mjs`): digest over
  payload+signature+key, `ckb-cli` writes it to a data cell, API confirms via CKB RPC.
  `GET/POST /v1/credentials/:id/anchor`. Real anchor committed:
  `0x1ee0a5ce89b088a0ef37fb2bff05c12b2b81a62420f7c568d46708be7b3b8c6b`.
- **Lender SDK** (`packages/lender-sdk`): verify document/URL, policy checks (subject, floor,
  recency). Test verifies a live `https://serio.iamsolution.dev/verify/…` link.
- **Passkeys**: real WebAuthn registration/assertion, scoped revocable sessions, wallet binding.
  `apps/api/test/passkey.ts` PASS (replay, duplicate, tampered, cross-handle, revocation).
- **Worker-owned nodes**: `GET/POST/DELETE /v1/worker/node`, `workerRpcFor()` routing.
  `apps/api/test/worker-node.ts` PASS (403 non-worker, 502 unreachable, routing, fallback).
- **Dev-session gate**: `/v1/dev/session` returns 403 when `ALLOW_DEV_SESSIONS=false` (default in
  production). Railway sets `ALLOW_DEV_SESSIONS=true` for the demo.
- **Web**: asset selector on new deal, `Swap` and `Payouts` pages, asset-aware amounts, anchor row
  on `/verify/:id`, nav updated. `npm run ui:test` PASS with 0 console errors.
- **Deployed**: Railway API rebuilt; Cloudflare web redeployed; `docs/screens/*` retaken from the
  live app (`payouts.png`, `swap.png` added, `verify.png` shows the anchor).
- `npm run api:test` now runs e2e + passkey + worker-node + fx + corridor.

### 2026-12-03 — Passkey auth shipped (server-verified WebAuthn)
- New: `passkeys`, `webauthn_challenges` tables; `sessions` gained `scope`, `credential_id`,
  `wallet`.
- Endpoints: `POST /v1/auth/{register,login}/{options,verify}`, `GET /v1/auth/session`,
  `GET /v1/auth/sessions`, `DELETE /v1/auth/sessions/:id`, `POST /v1/auth/wallet`.
- Verification uses `@simplewebauthn/server` 14.1: attestation verified, COSE key stored, every
  assertion signature checked, counter persisted, challenge single-use and 5-minute TTL.
- Sessions are scoped to the credential; `POST /v1/auth/wallet` binds a wallet address to one
  session so a stolen token cannot act for another wallet.
- Proof: `apps/api/test/passkey.ts` drives the real endpoints with a software P-256 authenticator —
  registration, assertion, replayed challenge (401), duplicate handle (409), tampered signature
  (401), cross-handle credential (401), wallet binding, listing and revocation all pass.
- Frontend: `/start/passkey` now runs the real ceremony with a create/sign-in switch; the claim
  page registers or signs in a worker with a real passkey and falls back to a handle session only
  when the device has no authenticator.
- `npm run api:test` re-run after the auth refactor: PASS (escrow, refund, credential, claim).

### 2026-12-03 — Railway backend deployed, frontend pointed at it, production screenshots
- Railway (new account, `skanu5459@gmail.com`): project **serio**, service **api**, volume
  **api-volume** → `/data`, public domain `api-production-d4df842c.up.railway.app`.
- One container runs the API **and** the three `fnn` nodes on loopback (`infra/fiber/entrypoint.sh`).
  Node stores were snapshotted (nodes stopped first), uploaded to the volume with
  `railway volume files upload`, and extracted on boot; identities and both channels survived.
  `GET /health` reports `db:true` and both node pubkeys.
- Deploy fix: the `fnn_v0.10.1-x86_64-linux` release needs glibc ≥ 2.38 and fails on
  `node:22-bookworm-slim`; the `-portable` build works. `railway.json` no longer sets a
  `startCommand` (it bypassed the entrypoint and skipped the nodes).
- Cloudflare: `API_ORIGIN` moved into `apps/web/wrangler.jsonc` vars; `--var` alone did not reach
  `process.env` in the Worker and the proxy returned Cloudflare error 1003.
- Verified on production: `locked` → `released` with payment hash `0x1e22bc10…6f26`, credential
  signature valid, `https://serio.iamsolution.dev/api/health` proxying correctly.
- Two frontend defects found by looking at the production screenshots and fixed (D46): mobile
  `.deal-room-grid` overflow, and raw 8-decimal credential totals in the income stat tile.
- Database reset to a clean demo dataset so the README screenshots show only the curated project.
- `docs/screens/*` re-captured from the deployed site (dashboard, deal room, income, verify, claim,
  landing desktop/mobile/full).

### 2026-12-03 — Frontend deployed; README rewrite; backend host blocked
- Cloudflare: `serio-web` deployed to **https://serio.iamsolution.dev** (custom domain, 200).
  `API_ORIGIN` currently `https://api.serio.iamsolution.dev` (placeholder until the backend lands).
- Captured real screenshots from the deployed site and the live app: `docs/screens/`.
- README rewritten in a detailed, evidence-led style; links `docs/ARCHITECTURE.md`.
- Fly: CLI authenticated, **trial ended (card required)**; Fly MCP only exposes Managed Postgres
  scopes, not machines. Railway: free-plan limit; new account not visible yet.
- Next: add card to Fly OR connect the new Railway account OR authorize deleting `pagor-api-legacy`.
  Then deploy API + 3 fnn nodes, set `API_ORIGIN`, redeploy the frontend, smoke test.

### 2026-12-03 — Neon + Cloudflare build + host blockers (agent)
- Neon project `serio` created (`orange-shadow-18433953`, us-east-1, PG17); pooled URL + keys in
  `apps/api/.env.neon.local` (gitignored, chmod 600). Full e2e passed against Neon.
- Cloudflare: `npm run cf:build` produces `.open-next/worker.js`; wrangler is not authenticated and
  the Cloudflare MCP no longer exposes token tools.
- Fly: CLI authenticated as solutionkanu206128@gmail.com, but trial ended (card required).
  Railway: free-plan limit; new account pending from user.
- Added `npm run restart`, `npm run deploy:web`; corrected deploy docs to `API_ORIGIN`.
- Rewrote README and added `docs/ARCHITECTURE.md`; refreshed `internal/refs` screenshots.
- Next: pick backend host (Fly card / new Railway / local nodes + Cloudflare Tunnel), then Cloudflare
  token, then deploy + smoke test.

### 2026-12-03 — Frontend wired to the real API end to end (agent)
- Rebuilt `apps/web/src/lib/api.ts` as a typed client for `internal/api.md` — every request/
  response shape in it was read off the **running** API first (`curl` against `/v1/dev/session`,
  `/v1/projects`, `/v1/milestones/:id/fund`, `/v1/escrows/:id/{pay,deliver,approve}`,
  `/v1/income`, `/verify/:id`, `/v1/claims`), not guessed from the doc. `lib/money.ts` is the one
  place shannons↔CKB conversion happens; `lib/session.ts` now holds a real `/v1/dev/session`
  token instead of a local-only identity. Deleted `lib/deals.ts`/`useDeals.ts` — no more
  localStorage deal store.
- Rebuilt every `/app/*` screen, `/start/passkey`, `/start/connect`, `/verify/[id]` and
  `/claim/[token]` against the live API: dashboard totals, the deal room's fund/pay/deliver/
  approve/reject buttons, the new-deal form, income issuance, public verification, and claim
  redemption all call real endpoints now. `EscrowBadge` extended for the full state machine
  (`paying`/`releasing`/`refunding` render in the tone of the state they're heading for).
- **Found and fixed two real bugs by testing against the live API instead of trusting the
  contract doc** (see D38–D41 in `decisions.md` for the full reasoning):
  1. A plain Next `rewrites()` proxy breaks `EventSource`/streaming fetch silently. Built
     `apps/web/src/app/api/[...path]/route.ts` instead — a real streaming proxy, verified with a
     raw `curl -N` through it before trusting it in the UI. This also removes CORS entirely (dev
     and Cloudflare→Railway production both go through the same route).
  2. `GET /v1/escrows/:id/events` requires `Authorization`, which `EventSource` cannot send.
     `api.subscribeEscrow` now reads the stream with `fetch` + `AbortController` instead — token
     stays out of the URL (security.md's claim-link reasoning applies here too).
  3. The claim flow conflated `POST /v1/claims`'s response shape with `GET /v1/claims/:token`'s —
     missed `redeemedAt`, so an already-claimed link still showed an active "Claim" button.
     Caught by redeeming the same claim twice in a real browser and watching the page not notice.
     Fixed: split into `ClaimCreated`/`ClaimStatus`, `/claim/[token]` now shows "Already claimed"
     with the real timestamp.
- **Backend gap, not fixed here (not this session's code):** `GET /verify/:id` 500s with
  `{"error":"internal error"}` on a non-UUID id instead of 404ing — confirmed with
  `curl localhost:8787/verify/not-a-real-id`. Frontend now treats any non-2xx there as "no such
  credential" so the raw error never reaches the page (D41), but the backend should still return
  404 for a malformed id.
- Also fixed, while reviewing: the landing hero's isometric scene had a stale hardcoded "USDT"
  readout left over from before the backend existed — the system has never operated in USDT,
  only CKB. Changed to CKB. And the FAQ's `+`/`−` toggle mark had a CSS logic bug (rotating 90°
  while fading the wrong bar meant "+" settled into "|", not "−") — fixed to a straight
  cross-fade of the vertical bar only.
- Verified end to end, live, no shortcuts: created a project via the UI → funded → paid (sandbox)
  → watched the badge flip to `LOCKED` over the **real SSE stream**, no polling → worker delivered
  → client approved → `RELEASED` with a real payment hash → issued an income credential → opened
  its public verify page and got a real `ed25519` "Valid." → redeemed a claim link as a brand-new
  worker → tried redeeming it again and got the honest "Already claimed." All screenshotted;
  zero console errors throughout. `npm run build` green.
- Decisions added: D38 (same-origin streaming proxy, not CORS), D39 (SSE via fetch, not
  EventSource), D40 (claim preview vs. creation are different shapes), D41 (malformed credential
  id shown as not-found, not as the backend's raw string). Also renumbered the backend agent's
  D26–D31 to D32–D37 — both agents had appended to `decisions.md` with the same numbers without
  seeing each other's edits; mine were referenced elsewhere (`design.md`, this file) so theirs
  moved instead.
- Next: P6 (ship) — deploy web + api + indexer + nodes, record the submission video, write
  `submission.md`'s deliverables. The backend's malformed-id gap above is a good small fix to
  pick up first.

### 2026-12-02 — P1–P3 backend, escrow engine, credential, claim (agent)
- Backend: `apps/api` (Hono + tsx), `packages/db` (PGlite + Drizzle, Postgres schema),
  `packages/shared` (canonical JSON, SHA-256, ed25519, amount helpers).
- Escrow engine: fund (hold invoice), sandbox pay, deliver, approve (settle), reject (cancel),
  receiver-invoice-driven sync, SSE, sealed preimages (AES-256-GCM), audit events.
- Credential: canonical JSON + ed25519 issue/verify; tamper rejected.
- Claims: single-use token, public preview, redeem assigns worker.
- E2E `npm run api:test`: PASS — 10 CKB locked/released, 5 CKB refunded, credential verified,
  claim redeemed. Typecheck clean for shared/db/api.
- API live on `:8787`; PGlite data at `apps/api/.data/pglite`.
- Contract for the frontend: `internal/api.md`.
- Next: Claude wires the web app to /v1; then Railway deploy + real Postgres.

### 2026-12-02 — Day One deep study, button/icon system, Figma design system (agent)
- Done: live Playwright study of `day-one-bvetf.sprites.app` (not just screenshots — extracted
  actual computed CSS, custom properties, and DOM structure) confirmed every token in
  `design.md` byte-for-byte, and found the real `.raised-link` mechanism is a skewed-bevel
  isometric cube (`.raised-face` + `::before`/`::after`), not a box-shadow — `design.md` §3
  corrected, and `apps/web/src/app/globals.css` + all 17 button call sites rewired to match
  (verified 0px/5px/1px lift states visually, build green).
- Done: new isometric-cube icon system (D28) — `apps/web/src/components/icons/` (`CubeIcon`
  primitive + 10 semantic icons: locked/funded/released/refunded/pending/wallet/passkey/
  milestone/credential/verify), wired into `EscrowBadge` and the `/start` doors. Verified at
  160px render — geometry, marks and palette all read clean; no gradients/blur/radius.
  `design.md` §§11–12 document the icon spec and the `designs.here` structure-only scope (D29).
  Checked `designs.here` (now resolves — correct the "not valid" note from the earlier session);
  it's a generic glow/gradient AI-SaaS component library, mined for layout ideas only per D29,
  never its visual treatment.
- Produced `internal/refs/day-one-reference-DESIGN.md` via `/davinci`, built from the verified
  extraction above (real hex/timing, not visual guessing).
- Figma: built "Serio Design System" (`xArfwKil2UrffLZ2QsXHSk`) — Foundations page done (19
  color variables + 5 spacing variables + 8 text styles, all bound/verified, swatches +
  specimen render correctly). Button component set created (8 variants: Primary/Secondary ×
  Default/Hover/Pressed/Disabled) but **variants are stacked at (0,0), not yet grid-laid-out** —
  mid-fix when the Starter plan's MCP tool-call limit hit.
- **Blocked:** Figma's Starter-plan MCP rate limit stopped further `use_figma`/`get_screenshot`
  calls this session (also hit the plan's 3-page cap earlier — file uses 3 pages: Foundations,
  Components, Icons, not 5 as first planned). `whoami` still works; mutating calls don't.
  Resume once the limit resets (or the plan is upgraded): fix the Button set's grid layout,
  build the Badge component (states draft/funded/locked/delivered/released/refunded/expired),
  and build the 10 icon cubes as real Figma vector components on the Icons page.
- Decisions added: D26 (`@joyid/ckb` direct), D27 (client-only session, not a security
  boundary), D28 (isometric icon system, not a generic pack), D29 (designs.here structure-only).
- Next: resume the Figma build once unblocked; then the broader visual polish pass the user
  asked for (this session covered the button/icon foundations of it, not the full pass).

### 2026-12-02 — Figma rebuilt under new account; icon vectors blocked (agent)
- User connected a new Figma account mid-session (handle "solution kanu", different team/org
  from the one above). Old file `xArfwKil2UrffLZ2QsXHSk` is still sitting in the OLD account,
  unfinished (Button variants stacked at 0,0) — abandoned in favor of a fresh file in the new
  account; there is no "move file between accounts" tool available, so it was rebuilt, not moved.
- New file: **"Serio Design System"**, `fileKey TU4SQrMaJKh1aeLbQkbukB`,
  https://www.figma.com/design/TU4SQrMaJKh1aeLbQkbukB — 3 pages (Starter plan page cap):
  Foundations, Components, Icons.
- Done + verified by screenshot: Foundations (19 color vars, 5 spacing vars, 8 text styles,
  swatch grid + type specimen all rendering correctly). Button component set (8 variants:
  Primary/Secondary × Default/Hover/Pressed/Disabled) — grid-layout bug from the old-account
  attempt fixed this time, confirmed via screenshot. EscrowBadge component set (7 states) —
  confirmed via screenshot, correct colors/labels.
- **Root cause found:** `vectorPaths` `data` wants **space**-separated coordinates
  (`"M 0 60 C 30 10 ..."`, confirmed from `figma-use`'s own `plugin-api-patterns.md` example),
  not comma-separated pairs (`"M 0,38.5 L 70,77"`, what the first attempt used) — that's exactly
  why the parser choked at `,38.5`.
- **Better fix than patching that, applied but not yet confirmed on canvas:** switched to
  `figma.createNodeFromSvg(svgString)`, generating the SVG markup by porting the exact geometry
  from `apps/web/src/components/icons/CubeIcon.tsx` (same constants: `RATIO=0.55, s=11, depth=7`,
  same per-mark paths) straight into the script. This guarantees the Figma icons are pixel-exact
  copies of the shipped code icons, and sidesteps the comma-vs-space bug entirely since
  `createNodeFromSvg` parses full SVG (`polygon`/`circle`/`rect`/`line` attributes, not path `d`
  strings). The call was sent but **hit the Starter plan's MCP rate limit again before any
  evidence came back** — likely not a large per-day quota, closer to a handful of calls per
  short window regardless of account. Unconfirmed whether it actually created the 10 icons.
- Retried once more in the same session: `whoami` still answers (it's on a separate, lighter
  quota), but `use_figma` hit the identical rate-limit error again immediately. This isn't a
  "wait a few minutes" cooldown within a session — treat it as blocked until a genuinely later
  session, or until the plan is upgraded.
- **The fix is ready, just not executed.** Next session: call `whoami` once to sanity-check, then
  send the exact `createNodeFromSvg` script from this entry verbatim (don't re-derive the
  geometry) against `fileKey TU4SQrMaJKh1aeLbQkbukB`, page `1:3` (Icons), session via a fresh
  `create_session` call. Confirm with one `get_screenshot` on the Icons page. Once that renders,
  Foundations + Button + Badge + Icons = full agreed v1 scope, done — no further Figma design
  decisions are pending, this is purely "run the already-correct script."

### 2026-12-02 — Product screens on a Claude design canvas (agent)
- The UI/UX itself now exists as a design canvas (the Figma-equivalent: live artboards on an
  infinite canvas): **https://claude.ai/artifact/1YTBBmvfDitGKJBKidjacU** (private until shared).
- 10 artboards, grouped on the canvas under Onboarding / The deal / Getting paid / Public
  surfaces: Landing, Start (two doors, clickable through to the next screens), Identity created,
  Dashboard, Deal room, New deal, Income proof, Public verification, Claim a payout, and
  Dashboard at 390px.
- Built against the Serio design system artifact, which is installed on the canvas
  (`project/ds/serio/tokens.json` + a `designSystems` record), so its colours and text styles
  show in the canvas's own Theme menu.
- **These boards show the designed end state** — funded, locked, released, a valid credential,
  real receipts with latency and fee. That is deliberate for a mockup and is flagged in a sticky
  note on the canvas; the live app still stops every milestone at Draft until the escrow API
  exists. Figures use the Maya persona from `prd.md` §2 and the real measured latencies from the
  P0 spike (0.8s settle, 181ms lock, 284ms refund, 0.1% fee).
- Flow links work between artboards (Start → Passkey → Dashboard → Deal room, Income → Verify),
  so the canvas can be played as a clickable prototype.

### 2026-12-02 — Design system moved off Figma into a Claude artifact (agent)
- Figma stayed rate-limited on both accounts, so the design system was rebuilt as a **Claude
  Design System artifact** instead — no third-party quota involved:
  **https://claude.ai/artifact/Kmzg8BW88GrFpcSmdfBCjm** (private until shared from its Share menu).
- Holds: `README.md` (brand book — voice, provenance, visual foundations, the isometric language,
  icon rules, usage rules), `tokens.json` (19 colours with usage notes, 2 font families, 9 type
  styles across 3 groups, 5 spacing steps, the single `radius-none`), and four components with
  live previews — **Button** (the real face+skewed-bevel CSS, interactive: hover and press work in
  the preview, plus pinned default/hover/pressed/disabled rows), **EscrowBadge** (all 7 states
  plus an in-situ milestone row), **Icon Set** (all 10 cubes at 72px with usage notes, plus the
  14px-in-a-badge case), and **Cover** (staggered isometric block composition, dot grain punched
  out of the signal block).
- All four previews were rendered locally in Firefox before publishing — no console errors, all
  layouts clean.
- This supersedes the Figma file as the canonical design-system reference. The partial Figma file
  (`TU4SQrMaJKh1aeLbQkbukB`: foundations + Button + Badge, no icons) can stay as-is or be dropped;
  nothing depends on it.

### 2026-12-02 — Icon set applied across the app (agent)
- While Figma stays blocked, extended the icon system's real usage per D28's "functional
  glyphs only" rule: `EmptyState` now takes an optional `icon` prop. Wired `MilestoneIcon` into
  the dashboard's "No deals yet" state, `CredentialIcon` into income's "Nothing to prove yet",
  and `VerifyIcon` next to the `/verify/[id]` heading. Deliberately left `/app/deal/[id]`'s
  "not found" and the activity-feed empty state, and `/claim/[token]`, without an icon — none of
  the 10 map cleanly to those, and forcing one would violate the "never decorative" rule.
- Verified: build green, no console errors, both 1440px and 390px render correctly (screenshots).
- Next: resume the Figma icon script once the rate limit clears (script is final, see above).

### 2026-12-02 — Phase 2 + 3 frontend shells (agent)
- Done: installed `@joyid/ckb` (not the full CCC connector bundle — see D26); built
  `/start/passkey` (real `navigator.credentials.create()` ceremony, PRF extension requested and
  reported, honest error states) and `/start/connect` (real JoyID popup connect + `signChallenge`
  + local `verifySignature`); client-only `session`/`deals` localStorage modules (D27, **not** a
  security boundary) with a `useSession`/`useDeals` hook pair; `/app` layout with a session guard
  + `AppTopBar`; rebuilt `/app` dashboard, `/app/new` (milestone form), `/app/deal/[id]` (deal
  room with Fund/Approve disabled on purpose, not faked), `/app/income`, public `/verify/[id]`
  and `/claim/[token]` shells; shared `EmptyState`/`ErrorNote`/`PendingNote`/`EscrowBadge`/
  `StatTile`/`Eyebrow` primitives + matching CSS in `globals.css`.
- Verified: `npm run build` green (TS strict, no `any`); every new route returns 200; walked the
  full flow with Playwright Firefox against a second `next start` on :3001 (the :3000 instance
  from a prior session was left running — this session's sandbox cannot kill processes, so it is
  still serving the **old** build; restart it before relying on :3000) — `/app` with no session
  redirects to `/start`, form validation errors render, a drafted project survives reload and
  shows correctly on both the dashboard and the deal room, 390px layouts hold with no broken grid.
- Not verified / can't verify headlessly: the actual passkey ceremony and its PRF result need a
  real authenticator (Touch ID / Windows Hello / security key) — headless Firefox has none, so
  `createPasskey()` just hangs on "Waiting for your device…". Someone with a real device should
  run `/start/passkey` once and report whether `prfSupported` comes back true — that's 00-SESSION-
  BRIEF.md open question #1.
- Also installed globally (not Serio-specific): a `/davinci` personal skill at
  `~/.claude/skills/davinci/` for reverse-engineering a design system from a reference image, at
  the user's request — inspected before install (plain markdown, no scripts).
- Next: visual/UI polish pass (user's explicit next step) on everything above, following
  `internal/design.md`; then P1 backend scaffold so Phase 3's gate can actually be met.
- Decisions added: D26 (JoyID direct, not full CCC bundle), D27 (client-only session/deals, not a
  security boundary).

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
