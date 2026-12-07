# SERIO — Hackathon Submission Plan

## 1. Required deliverables → where

| Requirement | Artifact |
|---|---|
| Project summary | `submission/summary.md` (300 words) |
| Target audience, market research, PMF, acquisition | `submission/market.md` (from `research.md`) |
| Team name + members | `submission/team.md` |
| Hosted product interface | URL + demo account |
| Video demonstration | ≤3 min, YouTube/Loom |
| Technical breakdown incl. Fiber usage | `submission/technical.md` (from `architecture.md` + `fiber-integration.md`) |
| Future roadmap + GTM | `submission/roadmap.md` (from `plan.md` + `gtm` section) |
| AI allowance claim | `submission/ai-allowance.md` |

## 2. Rubric map (score every criterion explicitly)

| Criterion | How Serio scores | Evidence |
|---|---|---|
| Functional completeness | Real escrow, release, refund, credential | Demo + video |
| User flow / UX | 3 screens, <60s to first payment | Video |
| Relevance to Fiber/CKB | Hold invoices + privacy + CKB credential | Technical section |
| Technical soundness | Real nodes, idempotency, audit log, honest limits | Architecture |
| User friendliness | Passkey, no seed phrase, no crypto jargon | Onboarding |
| Market viability | SEA payouts + credit data; comps and pricing | Market section |
| Documentation | This doc set + README + API docs | Repo |
| Practical usefulness | A worker gets paid and can prove income | Demo |
| Potential | Credit, multi-asset, LSP, corridors | Roadmap |

## 3. Video script (≤3:00)

**0:00–0:15 — Problem.** "Maya designed a logo for a client in Singapore. She'll see the money in
three weeks — if the platform doesn't freeze it first." Show a Deel-style hold screen (mocked, labelled).

**0:15–0:35 — Lock.** Client creates a milestone; Serio shows "1,200 USDT locked · verifiable."
Maya opens the claim link, sees the lock before starting.

**0:35–1:05 — Work + release.** Maya delivers; client approves; payment lands in 0.8s; receipt shows
1 on-chain tx and the fee. Cut to the channel view: funds moved, no platform balance.

**1:05–1:25 — Refund.** Second milestone rejected; funds return; state visible.

**1:25–1:50 — Income proof.** Maya generates a credential for 14 months; lender page verifies it;
individual payments are not shown.

**1:50–2:20 — Why Fiber.** One channel, many conditional payments, private by default, worker
self-custody. Contrast with card fees and public-chain salaries.

**2:20–2:50 — Market + GTM.** SEA freelancers; 0.5–1% fee; agencies as channel; credit-data moat.

**2:50–3:00 — Honest limits + close.** Trust-minimised, testnet, off-ramp partner. "Escrow that
can't be held."

## 4. Submission checklist

- [ ] Hosted URL live, mobile + desktop.
- [ ] Demo account seeded; no wallet install required to view.
- [ ] Video uploaded and linked.
- [ ] All 8 required fields complete.
- [ ] Mocked parts labelled in UI and text.
- [ ] Code access granted to judges (private repo invite or zip).
- [ ] AI allowance claim (≤$20) with receipts.
- [ ] Submitted on CKBoost before **Dec 18, 23:59 UTC**. No extensions.

## 5. Judge-proofing

- Open the hosted app on a phone in front of someone; if it needs explanation, fix it.
- Every number on screen must be real or labelled.
- One clear "whoa": the locked-funds badge and the 0.8s release receipt.
- Keep a recorded backup of the full flow in case testnet is down.
