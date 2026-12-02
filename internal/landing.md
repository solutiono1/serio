# SERIO — Landing Page Law

**Rule zero: the landing page is a poster, not a brochure.**
If a word does not name the product, name the action, or prove a number — delete it.

This file supersedes the landing copy in `prd.md` §7.

## 1. Text budget (hard limits)

Long scroll is **pacing**, not prose. The page earns length with space, sticky scenes and
sequence — never with paragraphs.

| Zone | Max words |
|---|---|
| Nav | 6 |
| Above the fold (H1 + sub + CTAs) | 18 |
| Each section head | 6 |
| Each support line | 10 |
| Each mono label | 4 |
| Footer columns | 3 items each |
| **Prose (headline, sub, support)** | **≤150** |
| **Total tokens incl. data, labels, links** | **≤240** |

Data labels, table values and footer links are not prose and do not count toward the 150.

No paragraphs. No feature grid. No testimonials. No FAQ. No pricing table. No "why us".

## 1b. Section map (long scroll)

1. **Header** — fixed; shrinks on scroll, hides on scroll-down, progress line, one CTA.
2. **Hero** — H1, 6-word sub, 2 CTAs, isometric ledger scene, 3-stage control strip.
3. **Band** — 4 stack items, mono, one line.
4. **Statement** — sticky, word-by-word reveal: "The platform shouldn't hold the money. It should hold the receipt."
5. **Workflow** — sticky, scroll-driven: Lock / Deliver / Release, with a live deal card.
6. **Ledger** — sample table + receipt + 4 figures.
7. **Compare** — 3 rows, platform vs Serio.
8. **Closing** — one headline, one sub, one CTA, one stamp.
9. **Footer** — 3 link columns, uppercase SERIO lockup, live network line.

Each section does one job. No section explains another section.

## 2. The 5-second test

A stranger must be able to say, unprompted, after five seconds:

> "It's escrow for freelancers that can't be frozen."

If they say "it's a crypto payment thing", the page failed. Cut until they say the sentence.

## 3. Wireframe

```
┌──────────────────────────────────────────────────────────────┐
│ serio                          How it works   [ Start a deal ]│
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Escrow that                                    ┌──────────┐ │
│  can't be frozen.                               │  SCENE   │ │
│                                                 │  isometric│ │
│  Locked before work.                            │  ledger   │ │
│  Released on approval.                          │  canvas   │ │
│                                                 │          │ │
│  [ Start a deal ]  [ See a live deal ]          │ 1,200    │ │
│                                                 │ LOCKED   │ │
│                                                 └──────────┘ │
├──────────────────────────────────────────────────────────────┤
│  01 Lock the budget.      02 Deliver the work.   03 Get paid.│
│  Held in the protocol.    The worker sees the    Instant.    │
│                           lock first.            Self-custody│
├──────────────────────────────────────────────────────────────┤
│  212 payments · 0.8s median · 0.0003 fee · 2 on-chain txs     │
├──────────────────────────────────────────────────────────────┤
│  Testnet demo · Non-custodial · Off-ramp via licensed partners│
└──────────────────────────────────────────────────────────────┘
```

One screen of hero. One band of three steps. One line of proof. Done.

## 4. Final copy (hero)

**Nav:** `serio` · `How it works` · `Start a deal`

**H1:** `Escrow that can't be frozen.`

**Sub (option A, 6 words):** `Locked before work. Released on approval.`
**Sub (option B, 12 words):** `Lock the budget before work starts. Release it the second it's approved.`

Default A. Use B only if user testing shows confusion.

**CTA:** `Start a deal` · secondary `See a live deal`

**Steps:**
1. `Lock the budget.` / `Held in the protocol.`
2. `Deliver the work.` / `The worker sees the lock first.`
3. `Get paid.` / `Instant. Self-custodial.`

**Proof strip:** `212 payments · 0.8s median · 0.0003 fee · 2 on-chain txs`

**Footer:** `Testnet demo · Non-custodial · Off-ramp via licensed partners`

## 5. Motion is the explanation

- The canvas scene carries the story: a locked tile (amber), a coin travelling, a released tile (green).
- Scroll: the three steps reveal as the scene advances. No text animation beyond a 8px rise.
- The proof strip counts once on entry, then stops.
- Nothing loops. Nothing bounces. `prefers-reduced-motion` → static frame + instant numbers.

## 6. Ruthless edit checklist

Before shipping any section, ask:
- [ ] Does this sentence name the product, the action, or a number?
- [ ] Would deleting it lose meaning? If not, delete.
- [ ] Is there more than one idea on this screen? Split or cut.
- [ ] Is any word jargon the user wouldn't say out loud?
- [ ] Does the page still make sense with every second sentence removed?

## 7. What we deliberately do not have

No "Trusted by". No logos. No testimonial carousel. No feature cards. No "Why Serio?" essay.
No roadmap. No team bios. No token. No waitlist. No cookie banner theatre.

The product is the proof. The page is the poster.
