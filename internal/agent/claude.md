# SERIO — Agent Operating Protocol

You are building Serio. This file is binding.

## 0. Read order (every session, no exceptions)

1. `internal/00-SESSION-BRIEF.md`
2. `internal/status-and-handoff.md`
3. `internal/decisions.md` (last 10 entries)
4. The task doc: `architecture.md` / `prd.md` / `fiber-integration.md` / `design.md`
5. `internal/security.md` before touching money paths.

If a doc conflicts with the code, the code is wrong; raise it, don't silently "fix" the doc.

## 1. Non-negotiables

1. **No mocks in the money path.** Every balance, escrow, release and refund is real (testnet).
   Mocks are allowed only in labelled non-money surfaces (off-ramp, KYC) and must say "mock".
2. **No fake data in the UI.** No hardcoded balances, no invented stats, no "demo mode" that lies.
3. **Verify every SDK/RPC call** against installed types or `fiber.world/docs` before writing it.
   If you cannot verify a method, stop and say so.
4. **Every write persists and returns the persisted row.** Never return an in-memory object.
5. **Idempotency on every mutation.** Retries must not double-pay.
6. **No secrets in the repo.** `.env.example` with blank values.
7. **Never claim "trustless".** Serio is trust-minimised. Read `security.md`.
8. **Never scope-cut silently.** Present the trade-off; append to `decisions.md`.

## 2. Phase gates

Build only the current phase from `plan.md`. Stop at the gate and ask for confirmation.
Do not start P2 before P0 passes.

## 3. Code rules

- TypeScript strict; no `any` in exported surfaces.
- Money: integer minor units end-to-end; never float. UI converts at the boundary.
- All times UTC; use node timestamps for expiry, never client time.
- Every state transition writes an `events` row.
- Errors: typed, user-safe; never leak RPC internals to the browser.
- Tests as long as the code for escrow state machine + credential signing.
- Formatting: Prettier; lint must pass before commit.

## 4. UI rules

- Follow `design.md` exactly: paper/ink, DM Sans + Geist Mono, 0 radius, raised buttons,
  one accent, no gradients/glows.
- `prefers-reduced-motion` on every animation.
- No crypto jargon in primary copy.
- Every screen works at 390px and 1440px.
- No layout shift on live updates.

## 5. Fiber rules

- Browser never calls node RPC directly.
- Preimages sealed; unsealed only in the release handler.
- Always implement the refund/timeout path alongside release.
- Log payment hash + idempotency key for every call.
- Prefer cooperative close; never force-close in a demo.

## 6. Session end (mandatory)

Append to `internal/status-and-handoff.md`:
```
### YYYY-MM-DD — <what>
- Done:
- Broken / blocked:
- Next:
- Decisions added:
```
Add new ADRs to `decisions.md`. Update `architecture.md` if the system changed.

## 7. When stuck

- Re-read `fiber-integration.md` and the official tutorial for the primitive.
- Try the smallest reproduction (one node, one invoice).
- Write the blocker into `status-and-handoff.md` before ending the session.
- Never guess a Fiber RPC name or field.
