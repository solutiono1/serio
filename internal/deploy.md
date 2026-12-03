# SERIO — Deploy Runbook (Neon · Railway · Cloudflare)

Status: **blocked on account resources**, code is ready.

## 1. Neon (database)

Need one value from the Neon console:

1. Create a project (region closest to the API; `aws-ap-southeast-1` for SEA).
2. Copy the **pooled** connection string (`postgresql://...-pooler...`).
3. Set it as `DATABASE_URL` on the API service.

The API runs `CREATE TABLE IF NOT EXISTS` on boot, so no separate migration step is needed for
the demo. Locally, `@serio/db` falls back to PGlite when `DATABASE_URL` is absent.

## 2. Railway (backend)

**Blocker:** the account is on the Free plan and project creation returns
`Free plan resource provision limit exceeded`. Existing projects: `pagor` (3 services), `Yazo` (1).
Resolve by upgrading to Hobby, or deleting an unused project/service.

Once unblocked:

```bash
cd /home/solution/serio
railway login                 # already logged in as solution kanu
railway init --name serio     # or use the MCP create-project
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

`Dockerfile` and `railway.json` are at the repo root; healthcheck is `/health`.

### Fiber nodes (pick one)

**A. Railway services (recommended, needs 3 services + 3 volumes).**
Each node runs `fnn` v0.10.1 from a small Dockerfile, mounts `/data`, writes `ckb/key` from
`FIBER_NODE_KEY` on first boot, and binds RPC to the container's private IP
(`RPC_LISTENING_ADDR="$(hostname -i):8227"`) so no Biscuit token is needed on the private network.
P2P uses `/dns4/<service>.railway.internal/tcp/8228`. Then faucet-fund the new addresses and open
the two channels again (the spike script does this).

**B. Local nodes + Cloudflare Tunnel (demo only).**
Keep the current three nodes on this host, expose RPCs through a tunnel with a bearer-token
gateway, and point `CLIENT_RPC`/`WORKER_RPC` at it. The host must stay awake during judging.

## 3. Cloudflare (frontend)

Adapter: `@opennextjs/cloudflare` (supports Next 16.4.5+), `wrangler` 4.x.
Config is committed: `apps/web/open-next.config.ts`, `apps/web/wrangler.jsonc`.

**Blocker:** the web build currently fails in Claude's in-progress
`src/components/AppTopBar.tsx` (missing export). Deploy after the frontend build is green.

```bash
cd apps/web
npm i -D @opennextjs/cloudflare@^1.20.19 wrangler@^4
npm run cf:build
npx wrangler deploy --var API_ORIGIN:https://<railway-api-domain>
```

Add to `apps/web/package.json`:

```json
"cf:build": "opennextjs-cloudflare build",
"cf:preview": "opennextjs-cloudflare preview",
"cf:deploy": "opennextjs-cloudflare deploy"
```

The browser calls same-origin `/api/*`; `apps/web/src/app/api/[...path]/route.ts` proxies to
`API_ORIGIN`. Set that on the Worker at deploy time; do **not** set `NEXT_PUBLIC_API_URL` unless you
also configure API CORS (`WEB_ORIGIN`) for direct calls.

Custom domain: `serio.iamsolution.dev` (zone already active in the Cloudflare account).
Wrangler needs `CLOUDFLARE_API_TOKEN` with Workers Scripts:Edit, or `npx wrangler login`.

## 4. Order of operations

1. Neon `DATABASE_URL`.
2. Railway plan unblocked → create project/service → set env → deploy API.
3. Frontend build green → OpenNext build → `wrangler deploy --var API_ORIGIN=<api>`.
4. Point `WEB_ORIGIN` on the API at the Cloudflare domain; redeploy if needed.
5. Smoke: `/health`, then the full funded → released flow from the deployed UI.
