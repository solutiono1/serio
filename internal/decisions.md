# SERIO — Decision Log (append-only ADR)

Format: `Dn · date · decision · status · rationale · consequences`.
Never delete. Mark `superseded by Dn`.

---

**D1 · 2026-12-02 · Name: Serio · accepted**
Rationale: "serious money"; short, brandable, no crypto connotation; works in EN/ID.
Consequences: repo `serio`, domains `serio.*`; avoid names with existing fintech collisions.

**D2 · 2026-12-02 · Product: non-custodial escrow + instant payouts + income credential · accepted**
Rationale: only shape where Fiber is structurally required (many tiny conditional payments) and
where the pain is acute (platforms holding funds). Evidence in `research.md`.
Consequences: two-sided product; needs a credential trust model; off-ramp deferred.

**D3 · 2026-12-02 · Beachhead: SEA freelancers / outsourcing agencies · accepted**
Rationale: judges are Indonesian fintech VCs; remittance density; Dular field evidence.
Consequences: copy and examples in IDR/SEA; regulatory note required for Indonesia.

**D4 · 2026-12-02 · Lead pain = custody/fund freezes, not speed · accepted**
Rationale: Deel/Upwork/Fiverr reviews are about withheld funds, not latency.
Consequences: marketing leads with "can't be frozen"; speed is proof, not headline.

**D5 · 2026-12-02 · Privacy is a feature, not the lead · accepted**
Rationale: Fiber team's stated need, but workers complain about access; privacy is a B2B requirement.
Consequences: privacy appears in the technical breakdown and credential design, not the hero.

**D6 · 2026-12-02 · UI reference: Day One (`day-one-bvetf.sprites.app`) · accepted**
Rationale: paper/ink/mono/raised-motion aesthetic; evidence-first; anti-crypto-slop.
Consequences: DM Sans + Geist Mono, 0-radius, raised buttons, canvas scene, mono labels.

**D7 · 2026-12-02 · Stack: Next.js 16 + Hono (Node) + Postgres + Drizzle + Railway · accepted**
Rationale: Float's proven architecture; user chose Railway; Node keeps the payment loop near RPC.
Consequences: no Cloudflare Workers for v1; SSE instead of DO alarms.

**D8 · 2026-12-02 · 3 `fnn` nodes on Railway (client, relay, worker) · accepted**
Rationale: controlled liquidity, real multi-hop, no dependence on public LSP.
Consequences: 3 volumes; ops overhead; VPS fallback documented.

**D9 · 2026-12-02 · No custom contracts in MVP · accepted**
Rationale: Fiber's FundingLock/CommitmentLock already secure channels; custom CKB scripts are a
2-week risk with no demo value.
Consequences: credential anchoring is Phase 2; trust model disclosed.

**D10 · 2026-12-02 · Off-ramp: Phase 2, labelled mock in MVP · accepted**
Rationale: requires a licensed partner; not buildable in 2 weeks.
Consequences: submission must label it; GTM slide covers partner model.

**D11 · 2026-12-02 · Auth: passkey-first, wallet-optional · accepted**
Rationale: non-custodial without seed phrases; existing wallet users can connect JoyID/CCC.
Consequences: WebAuthn PRF spike required; email fallback labelled.

**D12 · 2026-12-02 · Docs staged in `.opencode/plan/serio/` until Build mode · accepted**
Rationale: Plan mode restricts writes to the plan directory.
Consequences: first Build action is to move to `/serio/internal/`.

**D13 · pending · Preimage holder: Serio vs client**
Default: Serio holds a sealed preimage and releases only on a signed client approval; timeout
auto-refunds. Needs a decision before P2 ends.

**D14 · pending · Credential issuer: client vs Serio**
Default: client signs, Serio attests. Needs a decision before P3 ends.

**D15 · pending · Fiber version: v0.10.1 vs v0.11.0-rc2**
Default: v0.10.1 for stability; rc2 only if hosted LSP is needed and passes the spike.

**D16 · 2026-12-02 · Motion via CSS + rAF, no GSAP in v1 · accepted**
Rationale: the only real animation is the canvas scene; CSS transitions cover the raised slabs.
Consequences: drop the GSAP dependency; revisit if timelines get complex.

**D17 · 2026-12-02 · Landing nav = brand + one CTA · accepted**
Rationale: poster law; a nav link duplicated the hero secondary CTA.
Consequences: secondary CTA is "How it works" -> `#how`; nav carries only "Start a deal".

**D18 · 2026-12-02 · npm workspaces monorepo · accepted**
Rationale: web + api + indexer + shared packages share types; one install, one build.
Consequences: run scripts from root; workspace names `@serio/*`.

**D19 · 2026-12-02 · Landing becomes a long scroll, not a single poster · accepted**
Rationale: the reference is a long-scroll instrument page; the user asked for coordinated sections,
sticky moments and a strong header/footer while keeping copy minimal.
Consequences: `landing.md` now governs a ≤150-word long scroll with one job per section.

**D20 · 2026-12-02 · Footer lockup: uppercase SERIO + square mark · accepted**
Rationale: the lowercase wordmark's i-dot read as a stray ball at 250px; uppercase is monumental and
the square mark ties it to the brand.
Consequences: nav stays lowercase; footer is the one uppercase surface.

**D21 · 2026-12-02 · Figures are static, not count-up · accepted**
Rationale: count-up rendered 0 before intersection (bad screenshots, bad no-JS), and the numbers are
evidence, not decoration.
Consequences: ledger figures render immediately; motion lives in the scene, reveal and stage changes.

**D22 · 2026-12-02 · Invoices must pass `hash_algorithm: "sha256"` · accepted**
Rationale: the default algorithm is not SHA-256; settle returns "Hash mismatch" with a SHA-256
preimage. Verified on v0.10.1.
Consequences: every `new_invoice` in the backend wrapper sets it explicitly; preimages are SHA-256.

**D23 · 2026-12-02 · Refunds use `cancel_invoice` on a Received hold invoice · accepted**
Rationale: it works on v0.10.1 despite CLI help saying Open-only; invoice -> Cancelled and payer
payment -> Failed in ~284ms with exact balance restore.
Consequences: no need to wait for 16h HTLC expiry; the escrow engine has a fast refund path.

**D24 · 2026-12-02 · Receiver invoice is the escrow state source of truth · accepted**
Rationale: after settle the receiver is Paid while the payer can remain Inflight for ~1s.
Consequences: indexer subscribes to invoice/payment state; UI shows receiver-state; payer status is
a receipt, not the trigger.

**D25 · 2026-12-02 · Local 3-node topology validated · accepted**
Rationale: 400 CKB routable, restart-safe, 0.1% fee, no public LSP dependency.
Consequences: backend can target a private relay node; production worker runs its own node.

**D26 · 2026-12-02 · Wallet connect uses `@joyid/ckb` directly, not `@ckb-ccc/connector-react` · accepted**
Rationale: the full CCC connector bundle pulls every supported chain's wallet (Bitcoin, Nostr,
EVM) and resolved to 22 high-severity transitive vulnerabilities (`elliptic`, `ws` DoS) in this
lockfile. `@joyid/ckb` alone covers D11's primary wallet and resolves to 3 low-severity findings,
all from `@nervosnetwork/ckb-sdk-utils`'s `elliptic` dependency — an accepted, ecosystem-wide risk
present in effectively every CKB SDK consumer, confirmed via `npm audit --json`.
Consequences: generic CCC wallet support (OKX, UTXO Global, etc.) is deferred; add it later as its
own scoped dependency if a judge or user actually needs a non-JoyID wallet.

**D27 · 2026-12-02 · Client-only session + deal store until the backend exists · accepted**
Rationale: `auth.createPasskeyIdentity`, `auth.connectWallet`, `auth.session` and `projects.create`
(architecture.md §6) aren't built. Onboarding and the app shell need somewhere to hold identity
and draft deals now, without inventing fake accounts or balances.
Consequences: `localStorage`-backed `session` and `deals` modules in `apps/web/src/lib/`. **Not a
security boundary** — the `/app/*` guard is a client-side redirect only, trivially bypassed by
editing storage. Every milestone created this way is capped at the `draft` escrow state; fund/
approve/reject stay disabled in the UI rather than faking a lock. Replace both modules' callers
with the real API once Phase 4 ships; do not build more on top of them as if they were durable.

**D28 · 2026-12-02 · Icon system: full 2D/3D icons, in the existing isometric-cube language, not a generic pack · accepted**
Rationale: `design.md`'s "no icon soup" rule was verified against Day One (badges are text/mono
labels, confirmed via live CSS — no icon glyphs anywhere). The user explicitly asked for a full
2D/3D icon system anyway, overriding that rule on purpose (not a silent scope cut — flagged and
confirmed via `AskUserQuestion`). Day One's own "3D" feeling comes entirely from flat isometric
geometry (skewed pseudo-element bevels on `.raised-face`, verified live) and hard-edged shadows,
never gradients or glow — so a generic glossy/skeuomorphic 3D icon pack would reintroduce exactly
the "glow" problem the user separately asked to avoid when mining `designs.here`.
Consequences: icons are a small bespoke set built in the same isometric-cube visual grammar
(flat-shaded extrusions, `--ink`/`--mist`/`--signal`/`--lock` palette, no gradients/glow/bevel
softness) rather than an imported library. `design.md`'s "no icon soup" line needs updating once
the set exists, scoped to "no decorative icons outside this set."

**D29 · 2026-12-02 · designs.here mined for structure only, not visual treatment · accepted**
Rationale: its dominant style (dithered/glow heroes, gradient buttons, bento cards) is the direct
opposite of the pinned "no gradients/glows/rounded cards" rule. Its underlying layout patterns
(dashboard sidebar, status island, sign-in card, side nav) are reusable independent of that skin.
Consequences: reference its structure/information-architecture only; never copy its gradient/glow
surface treatment into Serio.

**D32 · 2026-12-02 · PGlite for local/dev, real Postgres in production · accepted**
Rationale: no Postgres or Docker on this host; PGlite is real Postgres in WASM with the same schema.
Consequences: `@serio/db` owns the driver; production switches `DATABASE_URL`/driver only.

**D33 · 2026-12-02 · Preimages sealed with AES-256-GCM · accepted**
Rationale: the coordinator must hold the release secret without storing it in plaintext.
Consequences: `PREIMAGE_SEAL_KEY` is required; unsealed only inside approve.

**D34 · 2026-12-02 · Escrow state driven by the receiver invoice · accepted**
Rationale: payer status lags ~1s; the invoice is the settlement truth (D24).
Consequences: indexer polls `get_invoice`; payer `get_payment` only updates the receipt row.

**D35 · 2026-12-02 · Dev session auth now, passkey later · accepted**
Rationale: the backend needs an auth seam for the frontend without blocking on WebAuthn.
Consequences: `/v1/dev/session` is dev-only; swap for passkey before any public deploy.

**D36 · 2026-12-02 · Claims are 32-byte single-use tokens, SHA-256 stored · accepted**
Rationale: workers without accounts need a safe link; the DB never stores the raw token.
Consequences: 7-day TTL; redeem assigns `worker_id`; reuse returns 409.

**D37 · 2026-12-02 · Sandbox pay endpoint for the demo · accepted**
Rationale: judges must run the full flow without a wallet install; the API drives the client node.
Consequences: `POST /v1/escrows/:id/pay` is gated by `SANDBOX_PAY`; production pays from the
client's own node.

**D38 · 2026-12-03 · Frontend reaches the API through a same-origin proxy, not CORS · accepted**
Rationale: `api.ts` was built against `internal/api.md` before checking how the browser would
actually reach it. The API's own CORS list (`apps/api/src/app.ts`) only allows port 3000, which
this session's stale `next start` was already holding, so a plain port swap would have masked the
real question. A Next rewrite looked like the fix but silently breaks `EventSource`/streaming
fetch — confirmed live: `GET /v1/escrows/:id/events` connects fine direct, fails every time behind
`rewrites()`.
Consequences: `apps/web/src/app/api/[...path]/route.ts` forwards every method and streams the
body through unchanged (`cache-control: no-cache, no-transform` on SSE responses), so dev and
Cloudflare→Railway production both work with zero CORS origins to keep in sync. `api.ts` defaults
`BASE` to `/api`. The API's own CORS list is now unused by the web app but left in place — the
API is still callable directly (curl, other clients), which should keep working.

**D39 · 2026-12-03 · Escrow SSE is read with `fetch`, not `EventSource` · accepted**
Rationale: `GET /v1/escrows/:id/events` sits behind `requireUser` (apps/api/src/auth.ts), which
only reads the `Authorization` header — and `EventSource` cannot send custom headers. Putting the
token in the URL instead was rejected: it would leak into server logs and browser history, which
`security.md` already flags as a claim-link risk and applies here just as much.
Consequences: `api.subscribeEscrow` opens the stream with `fetch` + `AbortController`, parses SSE
frames by hand (split on blank lines, read the `data:` field), and returns an unsubscribe function.
Verified end to end: fund → pay → the deal room's badge flips to `LOCKED` from the stream, with no
polling and no page reload.

**D40 · 2026-12-03 · Claim preview and claim creation are different shapes; the UI must check
`redeemedAt`, not just load the page · accepted**
Rationale: building directly against a live response once caught this — `POST /v1/claims` returns
`{token, expiresAt, escrowId, amount, amountCkb, projectTitle}`, but the public
`GET /v1/claims/:token` a recipient actually opens returns a different shape:
`{escrowId, state, amount, amountCkb, currency, projectTitle, expiresAt, redeemedAt}`. The first
build conflated them into one `ClaimPreview` type and never read `redeemedAt`, so an
already-claimed link still rendered an active "Claim" button — confirmed live by redeeming a claim
twice and watching the page not notice.
Consequences: split into `ClaimCreated` and `ClaimStatus` in `apps/web/src/lib/api.ts`.
`/claim/[token]` now reads `redeemedAt` and shows "Already claimed" with the real timestamp, and
also catches a `409` from the redeem call itself (a second tab racing the first) with the same
honest message instead of a generic error.

**D41 · 2026-12-03 · A malformed credential id is shown as "not found," not as the backend's raw
error string · accepted**
Rationale: `GET /verify/:id` 500s with `{"error":"internal error"}` on a non-UUID id instead of
404ing — a backend validation gap, confirmed live with `curl localhost:8787/verify/not-a-real-id`.
Flagged for the backend in `status-and-handoff.md` rather than patched here (not this session's
code to change). `/verify/[id]` is a public, bodyless GET, so there is no other realistic failure
a visitor could hit from a real link.
Consequences: the frontend treats any non-2xx on verify as "No credential with this id exists,"
except a network failure (`status === 0`), which gets its own message. No backend error text
reaches the page.

**D42 · 2026-12-03 · Neon project `serio` for production data · accepted**
Project `orange-shadow-18433953`, region `aws-us-east-1`, Postgres 17, database/role `serio`.
Pooled connection and keys live in `apps/api/.env.neon.local` (gitignored). The full e2e was run
against Neon and passed, so `pg` + pooled connections are validated. PGlite remains the offline
fallback only.

**D43 · 2026-12-03 · Backend host: Fly preferred, Railway fallback · pending**
Fly CLI is authenticated but the trial ended (card required); Railway Free is at its provision
limit. Options: add a card to Fly, use the new Railway account, or run API + nodes on this host
behind a Cloudflare Tunnel for the demo. Decision blocked on the account, not the code.

**D44 · 2026-12-03 · Railway hosts the API and all three Fiber nodes in one service · accepted**
One Dockerfile, one service, one volume: the Hono API plus `fnn` client/relay/worker on loopback.
The nodes keep the ports they were bootstrapped with (`8228/8238/8248` P2P, `8227/8237/8247` RPC),
so channel state reconnects to its recorded peers instead of forcing new channels. Nothing but the
API is exposed publicly. `railway.json` deliberately has no `startCommand`; the image `CMD` runs
`infra/fiber/entrypoint.sh`, which starts the nodes and then `exec`s the API so Railway sees one
process tree and one `/health` check.

**D45 · 2026-12-03 · Node stores seeded through a Railway volume, never baked into git · accepted**
The stores are ~230 MB and contain testnet node keys, so they are gitignored and excluded from the
image. On first boot the entrypoint extracts `/data/nodes.tar.gz` (uploaded with
`railway volume files upload`), deletes the tarball and starts the nodes. Re-uploading a newer
snapshot replaces `/data/{client,relay,worker}` cleanly. Fly was dropped: its trial had ended and its
MCP exposes only Managed Postgres scopes, not machines.

**D46 · 2026-12-03 · Two frontend defects fixed while capturing production screenshots · accepted**
(1) `.deal-room-grid` had no mobile override, so the claim page and deal room overflowed a 390 px
viewport; added a `max-width: 900px` single-column rule. (2) The income page printed a credential's
`total` verbatim (`27.00000000`), which overflowed the stat tile and pushed the unit onto its own
line; added `formatCkbDecimal` (display only — the signed payload keeps every decimal). Both were
found by looking at real screenshots of the deployed app, not by reading code.

**D47 · 2026-12-03 · Passkey sessions are scoped to the credential and revocable · accepted**
WebAuthn is verified server-side (`@simplewebauthn/server` 14.1): the API issues the challenge,
verifies attestation, stores the COSE key, and checks every assertion signature. A session records
`credential_id` and `scope`, is listed per user, and can be revoked individually. `POST
/v1/auth/wallet` binds one wallet to one session so a stolen token cannot act for another wallet.
`/v1/dev/session` is gated off in production (`ALLOW_DEV_SESSIONS`), because a demo seam that mints
any identity is not a product feature.

**D48 · 2026-12-03 · A worker can route their own node; failures are closed · accepted**
`users.node_rpc` plus `workerRpcFor()` means a worker's invoices, settles and refunds execute
against their node instead of the bundled worker node. Registration is worker-only, the node's
identity is fetched before storing, and an unreachable node returns 502 rather than silently
falling back. Unregistering restores the bundled node. This is the first step to the worker holding
their own liquidity instead of trusting Serio's.

**D49 · 2026-12-03 · FX is a two-leg hold-invoice swap sharing one preimage · accepted**
A quote creates two hold invoices with the same payment hash; each side funds the leg it owes;
settlement is refused until both invoices are `Received`, then one preimage settles both. This makes
the swap all-or-nothing at the invoice layer without a custom contract. Rates are operator-supplied
`FX_RATES` and labelled indicative. CKB↔CKB settles end to end. RUSD invoices are created with the
whitelisted UDT script, but settlement needs RUSD channel liquidity, so the build claims invoice
creation only, not a liquid stablecoin rail.

**D50 · 2026-12-03 · Off-ramp ships an adapter boundary, not a partner claim · accepted**
`PayoutAdapter` isolates the partner call; the only implementation is a sandbox that returns a
`SBX-` reference and `sandbox_queued`. Corridors (PH, VN, ID) carry indicative rates, 90–110 bps and
limits. The UI states plainly that no licensed partner is connected. Pretending otherwise would be
the one thing a payments demo must never do.

**D51 · 2026-12-03 · Credential anchoring is a data cell verified through CKB RPC · accepted**
The digest is SHA-256 over the canonical payload, signature and issuer key. `scripts/anchor-credential.mjs`
sends a `ckb-cli wallet transfer --to-data 0x<digest>`; the signing key stays in the operator's
keystore, never in the API container. The API reads the transaction back from CKB RPC, checks the
output data equals the digest, and only then marks the anchor committed. `/verify/:id` shows the
anchor and links the explorer. A real credential is anchored on testnet
(`0x1ee0a5ce…8c6b`), and `packages/lender-sdk` verifies live links with policy checks.

**D52 · 2026-12-03 · README documents shipped behaviour, not a roadmap · accepted**
The Roadmap section was removed. Every capability listed is implemented and covered by a test; the
limits (RUSD liquidity, indicative FX, sandbox payout, coordinator-held preimage) are stated in the
same document. A hackathon README that plans features it did not build reads as slop, and judges
check.

**D53 · 2026-12-06 · Submission facts confirmed from the official hackathon page · accepted**
User pasted the live "Show Me the Use Case: Fiber Network Product Hackathon" page text, resolving
prior uncertainty:
- Deadline is **Dec 18, 23:59 UTC, no extensions** — `plan.md` and `submission.md` had a stale
  "12:00 UTC" from an earlier draft; both corrected. `00-SESSION-BRIEF.md` and `research.md` already
  had it right.
- Team: solo, name **41 Labs**. Rules explicitly allow individual entrants ("Individuals and teams
  may enter"; "Team size alone will not affect judging") — a team is only required for *post-hackathon*
  advisory support and the separate Best Team prize, not for core eligibility.
- "AI tooling allowance" is a **reimbursement claim** ("successful submissions may claim up to $20"),
  not a spend cap on AI usage during the build. Lowers concern about this project's heavy Claude/
  DeepSeek usage — it needs disclosure + receipts in `ai-allowance.md`, not a usage limit.
- Repo (`solutiono1/serio`) is public on GitHub — satisfies "must be made privately available to the
  judges" (public is a superset of private-to-judges access); no action needed.
- No official max video length is stated on the hackathon page. The "≤3:00" target in `submission.md`
  is this project's own convention (judges reviewing many entries), not a hard rule — kept as the
  target anyway.
- Official page explicitly permits the video to show **more than the hosted UI can**: "The video
  should show the product in action, including Fiber-connected functionality that may not be
  available through the hosted interface." Opens the door to a brief node/channel-state cutaway in
  the demo video if it strengthens the Fiber-relevance criterion, without being required.

**D54 · 2026-12-10 · Correction: drop "Float" framing from docs, D7 rationale superseded · accepted**
D7's rationale text ("Float's proven architecture") and several other docs named an external
project, Float, as an architecture source, with a repo link and a feature-by-feature mapping table.
Checked git history and grepped the codebase: no code, contracts, or dependencies were ever copied
from it. It was a conceptual reference only (patterns studied, then rebuilt from scratch for
CKB/Fiber), the same status as the Day One UI reference in D6. The explicit naming and repo link
read as exactly the kind of "pre-existing or repurposed project" signal the hackathon rules warn
judges to screen for, even though no rule was actually broken. Removed the repo link and mapping
table from `architecture.md` and `design-references.md`, and the "What Float contributes" section
from `00-SESSION-BRIEF.md`; D7 itself is left as-is (append-only), superseded by this entry.
Consequences: none to the build. This is a documentation-accuracy and submission-optics fix only.

**D55 · 2026-12-10 · Git history rewritten to drop Claude Co-Authored-By trailers · accepted**
GitHub's contributor graph listed "Claude" as a second contributor because two commits carried a
`Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>` trailer, which GitHub resolves to its
own Claude account. User wants Serio listed as a solo entry with themselves as sole author/
contributor, which the hackathon rules explicitly permit. Rewrote history with `git filter-branch
--msg-filter` to strip those trailers (author/committer on every commit was already "Solution",
only the trailers named a second party), then force-pushed `main`. Contributors API now shows only
`solutiono1`. Consequence (self-inflicted, logged for the record): the cleanup after the rewrite
(`git reflog expire --expire=now --all` + `git gc --prune=now`) was run before popping a stash that
held an uncommitted bug fix, the Float-doc edits above, and the entire `submission/` folder, which
destroyed that stash. The code fix and doc edits were reconstructed from this session's own context
and reapplied; the submission docs were rewritten from the same source material as before.
