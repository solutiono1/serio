# SERIO — Design System & UI Reference

Reference: **Day One — First Run Observatory** (`https://day-one-bvetf.sprites.app`).
Read this with the live site open. The goal is to reproduce the *system*, not copy the content.

## 1. What the reference is

A light, paper-textured, editorial "instrument panel": huge display type, monospace labels,
flat 0-radius surfaces, thin rules, and **physical-feeling raised buttons**. The only motion is
state change and scroll reveal. It reads as evidence and measurement, not marketing.

Why it fits Serio: escrow is about proof, locks, receipts, and verification. This aesthetic makes
money feel audited rather than hyped. It is the opposite of gradient/glow crypto UI.

## 2. Tokens (measured from the reference)

```css
:root {
  --ink:    #080a09;
  --muted:  #505650;
  --mist:   #f0f3ee;
  --line:   #dce1da;
  --paper:  #ffffff;
  --focus:  #1f59b5;

  --gap: 12px;
  --pad: 24px;
  --width: 1740px;

  --mono: "Geist Mono", monospace;
  --sans: "DM Sans", Arial, sans-serif;

  --texture: radial-gradient(#a8b2a7 0.55px, transparent 0.7px) 0 0 / 5px 5px;
}
```

Type scale (from `site.css` / `observatory.css`):
- `h1`: `clamp(56px, 7.22vw, 104px)`, weight 400, tracking `-0.035em`, line-height 1.
- `h2`: `clamp(36px, 4.4vw, 64px)`.
- `h3`: `clamp(26px, 2.65vw, 38px)`.
- `.lede`: `clamp(17px, 1.5vw, 22px)`, weight 350, muted, `max-width: 62ch`.
- Labels/eyebrows/table headers: `12px/1.35 var(--mono)`, uppercase, tracking `0.025em`.
- Body: `400 16px/1.4 DM Sans`.

Layout: 12-column grid, `gap: 12px`, page width `min(100% - 24px, 1740px)`, `padding: 24px`.
No border radius anywhere. Borders are 1px `--line`.

## 3. The "raised" interaction (the signature)

**Corrected 2026-12-02** against live CSS extraction (Playwright, not visual guessing — see
`internal/refs/day-one-reference-DESIGN.md`). The original note below described a box-shadow
approximation; the real reference is a literal isometric cube, which is why it should be rebuilt
this way in Serio too, not left as a shadow trick.

Real mechanism: `.raised-link` wraps a `.raised-face` span.

```css
.raised-link { /* --edge is a THICKNESS (px), not a color */
  --lift: 0px;
  --travel: 5px;
  --edge: 0px;
  --surface: #000;   /* face fill, idle */
  --over: #242424;   /* face fill, hover/focus */
  --side: #575d56;   /* left bevel fill */
  --base: #323432;   /* bottom bevel fill */
  --motion: 400ms cubic-bezier(0.75, 0, 0.1, 0.99);
  position: relative;
  isolation: isolate;
}
.raised-face {
  transform: translate(var(--lift), calc(0px - var(--lift)));
  transition: transform var(--motion), background-color var(--motion);
  background: var(--surface);
}
.raised-face::before { /* bottom bevel */
  position: absolute; top: calc(100% + var(--edge)); left: calc(0px - var(--edge));
  width: calc(100% + 2 * var(--edge)); height: var(--lift);
  transform-origin: left top; transform: skewX(-45deg);
  background: var(--base); transition: height var(--motion);
}
.raised-face::after { /* left bevel */
  position: absolute; right: calc(100% + var(--edge)); top: calc(0px - var(--edge));
  height: calc(100% + 2 * var(--edge)); width: var(--lift);
  transform-origin: right top; transform: skewY(-45deg);
  background: var(--side); transition: width var(--motion);
}
```

Behaviour:
- Default: `--lift: 0` — the face sits flush, no bevel visible.
- Hover/focus: `--lift: var(--travel)` (5px) — the face translates **up and to the right**
  (`translate(5px, -5px)`), and the two bevels grow in beneath/beside it to fill the gap. This is
  the same geometry as the isometric scene's cube blocks — the button is a tiny cube, not a
  decorated rectangle.
- `:active` (press): `--lift: 1px` — a much smaller nudge than the full hover pop, giving a
  distinct "give" on click.
- A chevron glyph slides/cross-fades on `:focus-visible` via `--arrow-out`/`--arrow-in`/
  `--out-alpha`/`--in-alpha` — worth replicating on any button with a trailing arrow.
- Secondary variant overrides only the custom properties: `--edge:1px --surface:#fff --over:#fff
  --base:#dce1da --side:#f0f3ee` (bevels become neutral-scale, not grayscale-of-black).
- Nav/ghost variant: `--surface:var(--mist) --over:#e2e6df --base:#c8cfc6 --side:#dce1da`.
- Duration 400ms, `cubic-bezier(0.75, 0, 0.1, 0.99)` (fast start, long settle) — every variant.
- `prefers-reduced-motion: reduce` → `--travel: 0px` and no transition.
- **Verified universally zero border-radius** — buttons, status pills, badges, tiles — no
  exceptions found on the live reference.

Serio mapping:
- Primary CTA = black slab, lift/press.
- Secondary = white slab with `--line` edge.
- "Fund escrow" = black; "Approve" = green slab; destructive ("Reject") = white with red text only.

## 4. The canvas scene

The reference renders an **isometric 5×5 pixel grid** on `<canvas>`:
- Isometric projection with slope `0.575`.
- Tiles drawn as top face + left face + right face; hover highlights a single cell.
- Colors cycle through a 5-color palette; selected tile opens a "preview" face with mono text.
- Motion via `requestAnimationFrame` with exponential smoothing; pauses when off-screen or tab hidden.
- Scroll drives a `mint` progress value through a smoothstep.
- `ResizeObserver` + `devicePixelRatio` capped at 2.
- Touch: tap selects; hover highlight clears after 650ms.

**Serio scene concept:** an isometric **escrow ledger**.
- Each tile = a milestone or a payout.
- A "vault" tile holds a stack of coins; when a milestone is approved, one coin animates along a
  path to a "worker" tile.
- Locked tiles are muted/amber; released tiles flip to signal green.
- Hover shows a mono readout: `ESCROW / 1,200 / LOCKED / 0.8s`.
- On scroll, the scene assembles from "draft" to "settled."

Rules: ±30° repeating linear gradients for the ground (as reference), white cut-out corner,
`prefers-reduced-motion` falls back to a static frame.

## 5. Serio palette adaptation

Keep the paper/ink base. Add exactly **one** charged accent plus one state color:

| Token | Value | Use |
|---|---|---|
| `--ink` | `#080a09` | text, primary slabs |
| `--paper` | `#ffffff` | surfaces |
| `--mist` | `#f0f3ee` | secondary surfaces, tiles |
| `--line` | `#dce1da` | borders |
| `--signal` | `#0e5c3f` | Serio green: CTAs, verified, released |
| `--signal-2` | `#b9f27c` | live/streaming amounts, canvas glow |
| `--lock` | `#b07a1e` | escrow locked, pending |
| `--danger` | `#a3342a` | rejected/refunded text only |

No pure black/white text on pure white; use ink/paper. No gradients except the paper texture and
the canvas ground.

## 6. Motion spec

| Element | Behaviour | Timing |
|---|---|---|
| Raised buttons | press/lift | 400ms `cubic-bezier(0.75,0,0.1,0.99)` |
| Amount ticker | count up on settle | 700ms, easeOutExpo, monospace tabular |
| Locked badge | subtle pulse once on lock | 600ms, no loop |
| Release | coin travels scene + receipt slide | 800ms |
| Page enter | staggered 40ms, translateY 8px | 500ms |
| Sticky reading sections | text pinned, scene advances | scroll-linked |
| SSE balance | number crossfade, no layout shift | 200ms |
| Reduced motion | all of the above become instant | — |

Never animate decoration on a timer. Never loop. Never bounce.

## 7. Components

From the reference / Float:
- `TopBar` — brand, nav, mono status pill (`TESTNET`, `LIVE`).
- `RaisedButton` — primary/secondary/ghost.
- `Eyebrow` — mono uppercase with `⠿` prefix.
- `StatTile` — mono label + big number + delta.
- `EscrowBadge` — locked/funded/released with icon-free text.
- `AmountInput` — large mono, currency suffix.
- `Timeline` — milestone rows with mono timestamps.
- `Receipt` — modal slab with hairline rows.
- `CredentialCard` — issuer, period, total, count, "verify" link.
- `ActivityFeed` — mono rows, no avatars.
- `ErrorNote` — inline, red text, retry.
- `EmptyState` — one sentence + CTA.
- `NetworkPanel` (internal) — node health, channel balances.

## 8. Page mapping

| Page | Reference pattern | Serio content |
|---|---|---|
| `/` | hero + isometric scene + sticky statement + registry | "Escrow that can't be frozen" + ledger scene + 3-step proof + live stats |
| `/start` | two-column sheet | "Create identity" / "Connect wallet" as two raised slabs |
| `/app` | dashboard table + stat tiles | Balance, locked, incoming, deals, activity |
| `/app/deal/[id]` | evidence cards + timeline | Milestones, escrow state, approve/reject, receipt |
| `/app/income` | registry table | Period picker, totals, generate, share |
| `/verify/[id]` | evidence page | Big "VALID" + issuer + totals + what it proves |
| `/claim/[token]` | single-purpose sheet | "You've been paid" + one-tap claim |

## 9. Do / Don't

Do: white paper, 12px gaps, 1px rules, mono labels, huge type, one accent, real numbers, honest
labels ("testnet", "mocked off-ramp"), icons only from the isometric set in §11.
Don't: gradients, glows, purple, rounded cards, decorative icons outside the isometric set (D28),
emoji, "web3" copy, fake stats, looping animation, dark mode in v1.

## 10. Landing page

Governed by `internal/landing.md`. The landing page is a poster: <=70 words, one hero,
one band of three steps, one proof line. This supersedes the landing copy in `prd.md` §7.

## 11. Icon system (D28)

Serio is otherwise icon-free by default (badges are text, per §9) — this is a deliberate,
user-requested exception, not a reversal of that rule. Icons exist only inside this set and never
drift into generic icon-pack territory.

**Construction, not sourcing.** A generic 2D/3D icon pack (glossy, gradient-shaded, drop-shadowed)
would reintroduce the exact "glow" problem rejected when scoping `designs.here` (D29). Every icon
is instead a small flat-shaded isometric extrusion — literally the same geometry family as the
`.raised-face` button bevels and the landing canvas's cube blocks (`internal/refs/day-one-reference-DESIGN.md`
§6) — so a new icon reads as part of the same object language, not an import.

Rules:
- Isometric projection, same slope as the canvas scene (`internal/landing.md`/`Scene.tsx`).
- Three visible faces max per icon: top (lightest), left (`--side`-family), bottom/front
  (`--base`-family) — exactly the button bevel palette, recolored per semantic state
  (`--ink` neutral, `--signal` released/positive, `--lock` pending/locked, `--danger` refused).
- Flat fills only. No gradient, no blur, no drop shadow, no outline stroke doubling as a border.
- 0 border-radius on every face, matching every other surface in the system.
- Built as SVG (crisp at any size, themeable via the same CSS custom properties as the buttons),
  not raster/rendered 3D.
- Scope: functional glyphs only (locked/funded/released/refunded/pending, wallet, passkey,
  milestone, credential, verify) — never decorative or purely ornamental icons.

## 12. Secondary reference: designs.here (D29, structure only)

Mined for layout/information-architecture ideas only — dashboard sidebar arrangement, a status
"island" pattern, sign-in card structure. Its visual treatment (dithered/glow heroes, gradient
buttons, bento cards with soft shadows) is the opposite of this system and must never be copied
into Serio; only the underlying structure travels.
