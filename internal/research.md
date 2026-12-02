# SERIO — Research & Evidence Base

Compiled 2026-12-02. Use this in the submission's market/PMF sections. Verify numbers before
publishing; do not invent stats.

## 1. Hackathon mechanics

- Announcement: `talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-announcement/11371`
- Dec 4–18, 2026; submit by Dec 18 23:59 UTC. $20k pool. CKBoost submission.
- User-facing only; infrastructure ineligible; new projects only; code private-to-judges allowed.
- 9 criteria, no novelty bonus.

## 2. What the ecosystem says it needs

- Quake, *From Protocol Completion to Real-World Usability* (`fiber.world/blog/p/reivew_and_outlook`):
  three focus areas — wallet integration, business-facing enablement, liquidity. "These demos are
  not marketing material but concrete references."
- Fiber status check-in (`fiber.world/blog/p/status-check-in`): "Ecosystem & killer app … needs time."
  Names privacy examples: stablecoin salaries and merchant revenue must not be public.
- RetricSu AMA (`talk.nervos.org/t/the-fiber-network-ama-recap/10294`): build "niche payment use
  cases, creator-controlled self-hosted products, AI agent experiments, anything generating real
  cash flow on Fiber."
- Community: "infra and governance are no longer our main bottlenecks. User incentives and public
  visibility are." (`talk.nervos.org/t/infra-might-not-be-our-main-problem-anymore-incentives-might-be/10335`)
- Opportunity map (`talk.nervos.org/t/ai-machine-payments-and-fiber-in-2026-an-opportunity-map-for-ckb-and-fiber-developers/10665`,
  written with input from Hanssen, RetricSu, quake): x402/paid-API/generic metering = "reuse now";
  validate routed CKB-asset sessions and browser self-custody; frontier = Lightning↔Fiber,
  payment-linked portable rights, cross-operator events.

## 3. What the previous hackathon covered / missed

`talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671` — 66 projects:
13 wallet/payment UX, 32 node/routing/diagnostics, 21 merchant/liquidity/LSP. Winners: Clasp
(scoped agent permissions), CKB KeyWay, FiberGuard, Fiber Forge, Fiber Test Lab, Lightr, FiberNuts,
Fiber LSP Kit, Fiber Paid HTTP.

**Missed:** consumer apps, remittance/cross-border, POS/hardware, subscriptions, B2B invoicing,
fiat ramps, compliance/KYC, mobile-native, SEA/Indonesia-localised. (Subagent analysis of the
showcase + results.)

## 4. Judges and their incentives

- **chenyukang** — Fiber core; MPP, hold invoices, fiber-chat. Protocol correctness.
- **Hanssen** — DevRel lead, CCC SDK. DX, docs. "CKB lacks trustworthy, usable links to real-world assets."
- **RetricSu** — DevRel; L402, Fiber Audio Player, fiber-pay. Real cash flow, self-hosting.
- **quake** — Fiber lead; releases, explanatory demos. Working demos.
- **zhangsoledad** — CKB core/consensus. Rigor.
- **xjd** — CKB-VM cryptography. Cryptographic depth.
- **MDI Ventures** (Telkom; Alvin Evander): regulated digital-asset rails, trust and compliance,
  enterprise clients, clear revenue. Portfolio: NIUM, Xendit, Kredivo, Akulaku.
- **BRI Ventures** (Bank BRI; Markus Liman): financial inclusion, RWA, 280M underbanked Indonesians.
- **BlockDev**: Indonesian Web3 community (`x.com/blockdev_org`).

## 5. Market data (verify before citing)

- Remittances: ~$905B (2024), ~$685B to LMICs; average cost 6.36% (Q3 2025), digital ~4.59%.
- Wise: FY26 volume $243.5B, net revenue $2.5B, take rate ~0.52%, ~26% PBT margin.
- Deel: ~$1.4–1.5B ARR, $17.3B valuation, $49/contractor/month.
- EWA: ~$9B revenue market; DailyPay ~$235M revenue, $3.49 instant fee; criticised as ~750% APR.
- Creator payouts: $250–323B economy; platforms keep 20–45%; cross-border 2–4% + $20–50 wires.
- Merchant acquiring: cards ~2.9% + 30¢; Stripe stablecoin 1.5%; Coinbase 1%.
- x402: 160–230M txs but ~$50M volume, ~$28k/day real commerce (~50% wash).
- Streaming: Superfluid ~$200M TVL, Sablier >$1B streamed — DAO payroll only.
- Failures: Wyre, Wallet of Satoshi (MiCA), Chivo, Solana Pay at Shopify, Coinbase Commerce (Mar 2026).

## 6. Real complaints (quotes, Nov–Dec 2026 unless noted)

- Deel: "compliance review … over a month, and my funds remain inaccessible."
  `trustpilot.com/reviews/6b0e91f741f8fa6efc3763b3`
- Deel: "hold your payments in limbo as if it's their money, not yours."
  `trustpilot.com/reviews/6b0dbd91349303e169d7dc09`
- Fiverr: "$160 … withdrawal restriction citing suspicious activity."
  `trustpilot.com/reviews/6b0c4918608119c3ce0c7e84`
- Upwork: "account has been restricted since July 2026."
  `trustpilot.com/reviews/6b0f4b7e0ef1c2bda2357b30`
- Wise: "sent … $22,000 … only 19,912 arrived." `trustpilot.com/reviews/6b0f140b9d6534f6ef83652f`
- Remitly: "keep holding money for 2 or 4 days." `trustpilot.com/reviews/6b0f5e81c9b1e6fe4f32150d`
- DailyPay: "pure rip off … crazy amount for your own money." `trustpilot.com/reviews/6af9de3cbea0e692983015c1`
- EarnIn: "$2.99 … now $4.99 … still asks for tips." `trustpilot.com/reviews/6abd07fc9ff7c5248f760ccb`
- Square: "closed my account with nearly $18,000 in it." `trustpilot.com/reviews/6b055ee5ee3beeb3d11bd418`
- Stripe: "hold off on any payoffs for FOUR FULL MONTHS." `trustpilot.com/reviews/6b0e1a5666e961d76396ecad`
- YouTube: "no way … to ever hit the payout threshold." `news.ycombinator.com/item?id=16754815`

Ranking by acuteness × WTP × size:
1. Merchant settlement freezes (highest WTP; regulated; Indonesia crypto-payment ban).
2. Cross-border freelancer payouts (acute, captive, high WTP, 5–8% all-in).
3. Remittances (largest; brutal price elasticity).
4. EWA (proven fees; resented; regulated).
5. Subscription fatigue (real demand, weak monetisation).
6. Creator payouts (small per user).
7. Micropayments (real, but nobody to charge).

## 7. Field evidence

Dular (`talk.nervos.org/t/dular-what-mobile-money-users-taught-us-building-on-fiber/10717`):
- "Users don't want a wallet. They want a loop." Merchant circuits > P2P transfers.
- "The margin was never the fee." Cash-out tariffs, merchant collection, credit on the payment graph.
- "Identity is the last mile of every payments stack."
- Offline receiver is "THE bottleneck between a demo and a product."
- Sequencing: merchant tills → daily gig payouts → savings groups → credit → remittance last.

## 8. Competitive landscape

- Upwork/Fiverr: custodial escrow, ~20% take, account freezes.
- Deel: EOR + payroll, $49/contractor, compliance holds.
- Escrow.com: slow, expensive, no crypto.
- Twine (`talk.nervos.org/t/twine-is-up-try-buying-and-selling-ckb-without-an-exchange-using-fiber-and-nostr/11043`):
  P2P CKB trading with Fiber hold invoices + Nostr — adjacent, not services.
- Toku/Aleo: private stablecoin payroll (ZK). Validates the privacy need; custodial, different chain.
- FiberNuts: Cashu + Fiber community market — adjacent, event payments.
- FiberVPN, PagePay, ShareCut, EasyO: Spark-funded metered/QR/referral projects — avoid overlap.

## 9. Positioning conclusions

1. Lead with custody/freezes, not speed.
2. Use privacy as a technical differentiator, not the hero.
3. The income credential is the moat and the VC hook.
4. SEA is the beachhead because of the judges and the remittance density.
5. Do not build: generic checkout, x402/agents, tipping, another wallet, another dashboard.
