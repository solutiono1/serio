# SERIO — Plan

## 1. Thesis

> You cannot underwrite people who have no bank history — so build the payment rail that creates it.

Cross-border contract workers are paid late, in cash or through platforms that hold their money
and can freeze it. They have no provable income, so they cannot access credit. Serio fixes both
with one primitive: **funds locked in the protocol before work, released on approval, recorded as
a credential the worker owns.**

## 2. Scope

### In scope (MVP)
- Landing page (evidence/instrument aesthetic).
- Onboarding: create a Serio identity (passkey) **or** connect an existing wallet.
- Client: project + milestones, fund escrow, approve/release.
- Worker: accept, see locked funds, deliver, receive instantly, view income.
- Escrow engine on Fiber hold invoices (release + refund + timeout).
- Income credential: client-signed aggregate, public verification page.
- Public claim + verify pages.
- Hosted deployment + demo video + submission docs.

### Out of scope (roadmap)
Fiat off-ramp (mock only, labelled) · KYC/AML · custom CKB contracts · multi-asset swaps at launch
(CKB first, RUSD if time) · mobile app (PWA only) · marketplace discovery · arbitration · mainnet.

## 3. Phases and gates

| Phase | Dates | Deliverable | Gate |
|---|---|---|---|
| P0 Spike | Dec 2–3 | 2–3 `fnn` nodes; hold invoice created, paid, released, cancelled; latency measured | ≥98% success at demo amounts; release <3s |
| P1 Foundation | Dec 4–6 | Repo, CI, Postgres schema, auth, landing page, node deployment | App boots; auth works; nodes healthy |
| P2 Escrow | Dec 7–9 | Project/milestone/escrow state machine; client flow; worker receive | End-to-end funded → released on testnet |
| P3 Proof | Dec 10–12 | Income credential, verify page, claim links, dashboard polish | Credential verifies without Serio trust |
| P4 Ship | Dec 13–14 | Hosted, domain, seeded demo, video recorded | Judge clicks through in <60s |
| P5 Submit | Dec 15–18 | PRD, research, GTM, architecture, video, CKBoost submission | Submitted by Dec 18 12:00 UTC |

**Hard rule:** if P0 fails, stop and re-scope before writing product code.

## 4. Kill conditions

1. **Freelancers don't value seeing funds locked.** If the locked-funds moment isn't relief, the
   product is a vitamin → pivot to private payroll (Toku-style).
2. **Preimage/arbiter model is theatre.** If the coordinator can withhold with no timeout or
   dispute path, the escrow claim is false. Fix or drop.
3. **Per-milestone settlement unreliable.** Fall back to one escrow per project; keep the credential.
4. **No credible off-ramp story for Indonesia.** If the licensed-partner path is implausible,
   reposition to crypto-native clients first (DAOs, remote-first startups).

## 5. Success metrics

Hackathon: all 9 criteria addressed in `submission.md`; demo end-to-end with real testnet payments;
video ≤3 min showing money moving + credential verifying; target top 5.

Product: approval → funds <2s; fee 0.5–1% (vs Upwork ~20%, Deel $49/contractor/mo); credential
verify <1s without a Serio account; 100 workers / 3 agencies / $100k volume in 90 days.

## 6. Team and time

Solo + AI agents, full-time 8h+/day. One flow done perfectly beats five half-done.
No scope creep after Dec 12.

## 7. Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Fiber testnet flakiness | High | High | 3 controlled nodes, retries, pre-funded channels, recorded fallback |
| Railway TCP/volume issues | Medium | High | Outbound WSS to relay; persistent volumes; VPS fallback |
| Passkey PRF complexity | Medium | Medium | Email magic-link fallback, labelled |
| Credential trust model | Medium | High | Client-signed + Serio attestation; publish verification spec |
| Solo bandwidth | High | High | Ruthless scope cuts; no admin panel; no mobile app |
| Regulatory questions | Medium | Medium | Non-custodial rail; licensed off-ramp; disclose limits |

## 8. Definition of done

- [ ] Hosted URL works on mobile Safari + Chrome.
- [ ] Judge can fund escrow, approve, see worker paid in <60s.
- [ ] Income credential verifies from a public link.
- [ ] Video recorded, edited, uploaded.
- [ ] All submission fields complete.
- [ ] Code privately available to judges.
- [ ] `internal/*` current; `status-and-handoff.md` updated.
