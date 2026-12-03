# SERIO — Deploy Runbook (Neon · Railway · Cloudflare)

Status: **code ready; account resources pending.**

| Piece | State |
|---|---|
| Neon driver (`DATABASE_URL`) | ready |
| Railway Dockerfile + healthcheck | ready |
| Cloudflare OpenNext build | **built** (`.open-next/worker.js`) |
| Neon Serio database | **created + e2e passed** |
| Railway project | **blocked: free-plan limit** |
| Cloudflare CLI auth | **needs `wrangler login` or API token** |

## 0. Local sanity

```bash
npm run restart     # builds web, restarts API + web, verifies /health and the proxy
npm run ui:test     # Playwright: dashboard, deal room, SSE, verify, claim
```

`npm run restart` exists because a stale `next start` will serve an old bundle and 404
`/api/[...path]`. Always rebuild **and** restart.

## 1. Neon (database) — done

Project **serio** created: `orange-shadow-18433953`, region `aws-us-east-1`, Postgres 17,
database/role `serio`, pooled connection host `ep-odd-frost-bbha2a0t-pooler...`.

The connection string and the seal/signing keys are in `apps/api/.env.neon.local` (gitignored).
`npm run api:test` was run with `DATABASE_URL` pointing at Neon: **PASS** — schema, escrow,
refund, credential and claim all work on Neon, not just PGlite.

For Railway, copy `DATABASE_URL`, `PREIMAGE_SEAL_KEY`, `CREDENTIAL_SIGNING_KEY` from that file.

### Original steps

1. Create a project in the Neon console (region closest to the API; `aws-ap-southeast-1` for SEA).
2. Copy the **pooled** connection string (`postgresql://...-pooler...`).
3. Set it as `DATABASE_URL` on the API service.

The API runs `CREATE TABLE IF NOT EXISTS` on boot. Locally, `@serio/db` uses PGlite when
`DATABASE_URL` is absent.

## 2. Railway (backend)

**Blocker:** Free plan returns `Free plan resource provision limit exceeded`. Existing:
`pagor` (3 services), `Yazo` (1). Upgrade to Hobby, or delete an unused service.

Once unblocked:

```bash
cd /home/solution/serio
railway init --name serio
railway add --service api
railway link -p <project-id> -s api

railway variables -s api \
  --set DATABASE_URL='postgresql://...' \
  --set PREIMAGE_SEAL_KEY='<32-byte hex>' \
  --set CREDENTIAL_SIGNING_KEY='<32-byte hex>' \
  --set CLIENT_RPC='http://serio-client.railway.internal:8227' \
  --set WORKER_RPC='http://serio-worker.railway.internal:8227' \
  --set SANDBOX_PAY='true' \
  --set WEB_ORIGIN='https://serio.iamsolution.dev'

railway up -s api
```

`Dockerfile` and `railway.json` are at the repo root; healthcheck `/health`.

### Fiber nodes (pick one)

**A. Railway services (recommended, needs 3 services + 3 volumes).**
`fnn` v0.10.1 per node, `/data` volume, `ckb/key` written from `FIBER_NODE_KEY` on first boot,
RPC bound to the container private IP (`RPC_LISTENING_ADDR="$(hostname -i):8227"`) so no Biscuit
token is needed on the private network. P2P via `/dns4/<service>.railway.internal/tcp/8228`.
Then faucet-fund the new addresses and re-open the two channels.

**B. Local nodes + Cloudflare Tunnel (demo only).**
Keep the three nodes here, expose RPC through a token-gated tunnel, point `CLIENT_RPC`/`WORKER_RPC`
at it. The host must stay awake while judges look.

## 3. Cloudflare (frontend)

**Wrangler auth (pick one):**

**A. API token (recommended, no browser callback):**
1. Open `https://dash.cloudflare.com/profile/api-tokens` -> **Create Token**.
2. Use the **Edit Cloudflare Workers** template -> Continue.
3. Account: your account. Zone: `iamsolution.dev` (add it if the template asks).
4. Create -> copy the token.
5. Export it: `export CLOUDFLARE_API_TOKEN=...` (or paste it here and I will set it).

**B. Browser login:** `cd apps/web && npx wrangler login` -> open the printed URL -> approve.
The callback goes to `localhost:8976`, so the browser must reach this machine.

Adapter and deps are installed. `npm run cf:build` already produces `.open-next/worker.js`.

```bash
# one-time, or export CLOUDFLARE_API_TOKEN with Workers Scripts:Edit
npx wrangler login

# from the repo root
API_ORIGIN='https://<railway-api-domain>' npm run deploy:web
```

`apps/web/src/app/api/[...path]/route.ts` proxies same-origin `/api/*` to `API_ORIGIN`. Do **not**
set `NEXT_PUBLIC_API_URL` unless you also configure API CORS (`WEB_ORIGIN`) for direct calls.

Custom domain: `serio.iamsolution.dev` (zone already active in the Cloudflare account).

## 4. Order of operations

1. Neon pooled `DATABASE_URL`.
2. Railway unblocked → create project/service → set env → `railway up`.
3. `API_ORIGIN=<railway-api>` → `npm run deploy:web`.
4. Smoke: `/health`, then the full funded → released flow from the deployed UI.
