# Serio — Roadmap and Go-to-Market

## Shipped during the hackathon

Escrow lifecycle (fund, lock, deliver, approve/release, reject, refund, expiry handling), passkey
auth with no seed phrase in the default flow, an atomic CKB/RUSD FX swap, corridor payout quoting
for PH/VN/ID, worker-owned Fiber node routing, income credential issuance with optional on-chain
anchoring and a public no-login verify page, a lender SDK for verifying a credential document or URL
against a subject/floor/recency policy, and a hosted product on Railway with real Fiber testnet
nodes behind it. Everything in the money path is real, measured against live Fiber nodes, not
simulated.

## Near-term roadmap

1. **Licensed off-ramp partner** for PH/VN/ID, replacing the current sandbox `PayoutAdapter` with a
   real regulated partner, the single biggest gap between demo and a real product.
2. **Dispute path.** Today a client's approval or a timeout are the only two ways an escrow
   resolves; a real dispute/arbitration path for contested deliveries is the next trust-critical
   piece.
3. **Mobile-first flow**, likely a PWA rather than a native app, since the target audience does
   contract work primarily from a phone.
4. **Revenue splits** between collaborators on a single milestone, for agencies routing work to
   multiple workers on one contract.
5. **Credential-consuming lender pilot**: take the lender SDK already built and put it in front of
   one real microfinance or BNPL partner serving the same Southeast Asian freelancers.

## Go-to-market, three phases

1. **Direct to outsourcing agencies** in the Philippines, Vietnam, and Indonesia, who already feel
   the custody pain as a client-trust problem, not just a personal inconvenience, and who bring many
   workers onto the platform at once.
2. **Lender and fintech partnerships** built around the income credential as the wedge, not the
   escrow, letting Serio reach underbanked workers through partners who already have their trust.
3. **Corridor expansion** once the first licensed off-ramp partner is live, repeating the same
   agency-first motion in each new corridor.

## Pricing direction

A small percentage fee on released milestones (well under traditional platform take rates of 20 to
45%), with the income credential itself free to issue, since its value to Serio is in making the
escrow side stickier, not in metering it directly.

## Kill conditions, carried over from the original plan

1. If freelancers don't actually value seeing their funds visibly locked (the "relief" moment), the
   product is a vitamin, not a painkiller, pivot toward private payroll instead.
2. If the preimage/coordinator model turns out to be theatre, no real timeout or dispute path, the
   trust-minimised claim is false, and the architecture needs fixing or the product needs dropping.
3. If per-milestone settlement proves unreliable at scale, fall back to one escrow per project and
   keep the credential as the differentiator.
4. If there is no credible licensed off-ramp path for a given corridor, reposition toward
   crypto-native clients (DAOs, remote-first startups) first in that market.

## Honest limits, stated plainly

The off-ramp is explicitly mocked pending a licensed partner. There is no dispute/arbitration path
yet. The product has not been used by a real third-party worker or client outside of testing. These
are the real, current limits, not hidden behind roadmap language.
