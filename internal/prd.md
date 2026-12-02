# SERIO — Product Requirements

## 1. Positioning

**Serio is escrow that the platform cannot hold.**
Client: *"Prove the budget is real before work starts."*
Worker: *"See the money locked. Get paid the second it's approved."*
Lender: *"Verify real earnings without seeing private payments."*

**Voice:** plain, confident, money-first. No "gas", "chain", "bridge", "wallet address",
"liquidity", "HTLC", "preimage", "channel" in primary copy. Technical detail only in muted receipts
and docs.

## 2. Personas

**P1 Maya, 27, freelance designer (Jakarta).** $400–1,200/mo from 2–3 overseas clients. Paid via
Upwork/Deel/Wise; waits 7–30 days; one client froze a payment for 6 weeks. No payslip, no credit
history; rejected for a phone instalment plan. Wants certainty, same-day money, proof for lenders.

**P2 Arif, 34, runs a 12-person outsourcing studio (Bandung).** Bills overseas clients, pays
contractors weekly. Uses Wise/Payoneer; loses 2–4% on FX; hours reconciling. Wants cheaper payouts,
no float risk, retention.

**P3 Rina, 31, credit analyst at a SEA BNPL lender.** Cannot underwrite gig workers: no bank data,
no payslips, thin files. Wants a verified, consent-based, privacy-preserving income signal.

**P4 Judge.** 5 minutes, 60+ submissions, skeptical of crypto theatre. Wants one clear problem, a
working demo, a number, honest limits.

## 3. User stories (P0)

Client: create project with 1–5 milestones; fund milestone 1 and see funds locked; approve and see
instant payment; reject and see refund; see all milestone states.
Worker: open claim link and get identity without install; see exact locked amount; mark delivered;
see payment land <2s; generate income credential; share public proof.
Lender: paste proof link and see issuer, period, total, count, signature validity, and that
individual payments are not exposed.
Judge: click demo and run the flow without a wallet install.

## 4. Screens

| # | Route | Purpose | Key elements |
|---|---|---|---|
| 1 | `/` | Landing | Hero, canvas scene, live stats, how-it-works, proof strip, CTA |
| 2 | `/start` | Onboarding fork | "Create a Serio identity" / "Connect a wallet" |
| 3 | `/start/passkey` | Private identity creation | Passkey prompt, key generation, recovery, handle |
| 4 | `/start/connect` | Wallet connection | JoyID / CCC connector, signature |
| 5 | `/app` | Dashboard (role-aware) | Balance, locked, incoming, active deals, activity |
| 6 | `/app/new` | Create project | Title, milestones, amounts, currency, deadline |
| 7 | `/app/deal/[id]` | Deal room | Milestones, escrow state, approve/release, timeline |
| 8 | `/app/income` | Income proof | Period picker, totals, generate, share |
| 9 | `/claim/[token]` | Claim a payout | One-tap identity + receive |
| 10 | `/verify/[credential]` | Public verification | Issuer, totals, signature check, "what this proves" |
| 11 | `/app/settings` | Account | Identity, wallets, nodes, off-ramp (Phase 2) |

Mobile-first. Every screen works at 390px and 1440px.

## 5. Functional requirements

### P0
FR1 identity via passkey or existing CKB wallet · FR2 project + milestones · FR3 fund milestone
(create hold invoice, pay, confirm Received) · FR4 escrow states `draft → funded → locked →
delivered → released | refunded | expired` · FR5 approve → reveal preimage → settle → SSE update ·
FR6 reject → cancel → refund · FR7 timeout auto-refund · FR8 income credential (client-signed
canonical JSON, ed25519) · FR9 public verification · FR10 claim link without account · FR11 activity
feed from real rows · FR12 labelled demo mode.

### P1
RUSD escrows · CKB cell anchor for credentials · email notifications · batch release.

### P2
Off-ramp partner · dispute arbitration + witness · marketplace discovery · lending partner API.

## 6. Non-functional

Latency approval → balance ≤2s p95 · demo succeeds 20/20 runs · no per-payment amounts in
credentials/public pages · keyboard navigable, WCAG AA, `prefers-reduced-motion` · no preimage in
client bundle · idempotency on every mutation · rate limits · structured logs + audit trail.

## 7. Copy deck

H1 **"Escrow that can't be frozen."**
Sub **"Lock the budget in the protocol before work starts. Release it the second it's approved.
Give every worker an income record they own."**
CTA **"Start a deal"** / **"See how it works"**
Locked badge **"1,200 USDT locked · verifiable"**
Receipt **"Paid in 0.8s · 1 on-chain transaction · 0.0003 fee"**
Credential **"Verified earnings · 212 payments · 14 months"**
Empty **"No deals yet. Fund one to see the lock."**
Footer **"Non-custodial rail. Fiat off-ramp via licensed partners. Testnet demo."**

## 8. Non-goals

No token. No yield. No in-app lending. No DEX. No social feed. No NFTs. No "web3" language. No
wallet address in primary copy. No subscription.
