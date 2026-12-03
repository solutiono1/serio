# SERIO — Frontend ↔ Backend Integration Report

Date: 2026-12-03 · Method: Playwright Firefox against a fresh `next start`, the live API on `:8787`,
and the three Fiber testnet nodes. No mocks.

## Verdict

**PASS.** Every screen I exercised renders from the real API. Contract shapes match; the SSE stream
works through the same-origin proxy; the claim and verify flows behave honestly.

## Verified end to end

| Flow | Result |
|---|---|
| `/app` dashboard | lists a project created through the API |
| `/app/deal/:id` (released) | `Released` badge + receipt with the real payment hash |
| `/app/deal/:id` (funded) | `Pay invoice` action present |
| Live update | paying from the API flips `Funded → Locked` on screen **without reload** |
| `/verify/:id` | `Valid.` from a real ed25519 credential |
| `/claim/:token` | redeem → `/app`; second attempt → `Already claimed.` |
| Console | **0 errors** |

## Contract audit

- `apps/web/src/lib/api.ts` types match `internal/api.md` and the running responses.
- `payEscrow` reads `.escrow`; the API returns `{ payment, escrow }`.
- Amounts are shannon strings with `amountCkb`; the new-deal form converts CKB → shannons.
- `POST /v1/claims` returns `{ token, … }`; `GET /v1/claims/:token` returns `ClaimStatus`;
  `redeem` returns `{ project, … }`. All three are typed separately and used correctly.
- SSE is read with `fetch` + `AbortController` (EventSource cannot send `Authorization`); the
  parser uses the `data:` payload and ignores event names, which is compatible with the API.

## Findings (for deploy + future agents)

1. **Stale `next start` is a real trap.** After a build, the old server kept serving a bundle
   without `/api/[...path]`, so `/api/health` returned 404. Always rebuild **and restart**.
2. **`networkidle` never fires on the deal page** because the SSE connection stays open. Automated
   checks must wait for `domcontentloaded` and then a selector.
3. **Deployment contract:** the browser calls same-origin `/api/*`; the route handler proxies to
   `API_ORIGIN` (server env). On Cloudflare, set `API_ORIGIN` to the Railway URL. Do **not** set
   `NEXT_PUBLIC_API_URL` unless you also configure CORS (`WEB_ORIGIN`) for direct browser calls.
4. **The proxy is the reason SSE works.** `rewrites()` was removed deliberately; do not reintroduce
   it.

## Neon

Project **serio** created in Neon (`orange-shadow-18433953`, `aws-us-east-1`, PG17) and the full
e2e suite was run against it with `DATABASE_URL` set: **PASS**. The `pg` driver, schema and
pooled connection all work; PGlite is only the offline fallback now.

## Cloudflare build

`npm run cf:build --workspace @serio/web` succeeds with `@opennextjs/cloudflare` 1.20.19 and
`wrangler` 4.170 on Next 16.4.6. Output: `apps/web/.open-next/worker.js` (gitignored).
`wrangler` is **not authenticated** on this host; deploy needs `npx wrangler login` or
`CLOUDFLARE_API_TOKEN` with Workers Scripts:Edit.

## Reproduce

```bash
# API + nodes running, web built and started
npm run ui:test
```
