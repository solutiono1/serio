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

**D26 · 2026-12-02 · PGlite for local/dev, real Postgres in production · accepted**
Rationale: no Postgres or Docker on this host; PGlite is real Postgres in WASM with the same schema.
Consequences: `@serio/db` owns the driver; production switches `DATABASE_URL`/driver only.

**D27 · 2026-12-02 · Preimages sealed with AES-256-GCM · accepted**
Rationale: the coordinator must hold the release secret without storing it in plaintext.
Consequences: `PREIMAGE_SEAL_KEY` is required; unsealed only inside approve.

**D28 · 2026-12-02 · Escrow state driven by the receiver invoice · accepted**
Rationale: payer status lags ~1s; the invoice is the settlement truth (D24).
Consequences: indexer polls `get_invoice`; payer `get_payment` only updates the receipt row.

**D29 · 2026-12-02 · Dev session auth now, passkey later · accepted**
Rationale: the backend needs an auth seam for the frontend without blocking on WebAuthn.
Consequences: `/v1/dev/session` is dev-only; swap for passkey before any public deploy.

**D30 · 2026-12-02 · Claims are 32-byte single-use tokens, SHA-256 stored · accepted**
Rationale: workers without accounts need a safe link; the DB never stores the raw token.
Consequences: 7-day TTL; redeem assigns `worker_id`; reuse returns 409.

**D31 · 2026-12-02 · Sandbox pay endpoint for the demo · accepted**
Rationale: judges must run the full flow without a wallet install; the API drives the client node.
Consequences: `POST /v1/escrows/:id/pay` is gated by `SANDBOX_PAY`; production pays from the
client's own node.
