# SERIO — Security & Trust Model

## 1. What Serio can and cannot do

| Capability | Serio | Client | Worker | Protocol |
|---|---|---|---|---|
| Spend escrowed funds | No | No (after funding) | No (until release) | — |
| Reveal preimage | Yes (sealed) | Requests release | No | — |
| Delay release | Yes (coordinator) | Can refuse approval | — | — |
| Force refund | No (only cancel before settle) | Can request | No | Timeout |
| Freeze funds indefinitely | No | No | No | HTLC expiry |

**Claim we can defend:** funds sit in the channel, not on Serio's balance sheet; Serio cannot spend
them; a timeout returns them. **Claim we must not make:** "trustless." The coordinator is not
eliminated.

## 2. Threat model

| Threat | Mitigation |
|---|---|
| Serio server compromise | Preimages sealed with KMS/passkey; signing key separate; audit log |
| Malicious client approves then disputes | Signed approval; immutable receipt; no post-settle reversal |
| Malicious worker claims without delivery | Approval gate; evidence hash stored |
| Replay of claim/release requests | Idempotency keys + nonce + signature |
| Fake credential | Issuer signature + published issuer keys + optional CKB anchor |
| Phishing of claim links | Single-use tokens, short expiry, domain-bound, no secrets in URL |
| Node key theft | Keys only on node hosts; RPC private; Biscuit tokens scoped |
| Payment stuck | Timeout + cancel; UI shows state and next action |
| Data leak of earnings | Credentials expose aggregates only; no per-payment rows |
| Prompt-injection via agent | Agents never hold keys; no autonomous settlement |

## 3. Key management

- User keys: passkey-derived (WebAuthn PRF) → CKB key encrypted client-side. Fallback: encrypted
  server key + recovery phrase, clearly labelled.
- Preimages: generated server-side, sealed with envelope encryption; unsealed only in the release
  handler after signature verification; zeroed after use.
- Credential signing: ed25519 key in KMS; public key published at
  `/.well-known/serio-issuers.json`.
- Node keys: on the node host only; `FIBER_SECRET_KEY_PASSWORD` never in the repo.

## 4. Honest disclosures (put in the submission)

1. Escrow is trust-minimised; Serio is a coordinator, not a trustless contract.
2. Off-ramp is mocked in the demo; production requires a licensed partner.
3. Testnet only; no real funds.
4. Income credential is client-signed in the MVP; revocation is Phase 2.
5. No custom contracts; we rely on Fiber's audited scripts.
6. Known Fiber limits: offline receive, liquidity, MPP partial.

## 5. Regulatory note

- Non-custodial software is generally outside money-transmission definitions, **but** controlling
  payout, holding keys, or owning the fiat leg is not.
- Indonesia restricts crypto as a domestic payment instrument; position as a cross-border
  settlement rail with licensed off-ramp partners.
- Payroll rules (FLSA-style) require fiat/negotiable instruments in many jurisdictions; the
  workable model is fiat payroll with opt-in stablecoin conversion.
- Do not claim regulatory compliance we do not have.
