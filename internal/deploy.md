# SERIO — Deploy Runbook (Neon · Railway · Cloudflare)

Status: **deployed and verified.** Frontend, API, three Fiber nodes and the database are live.

| Piece | Where | State |
|---|---|---|
| Web | Cloudflare Workers (OpenNext) | **live** — https://serio.iamsolution.dev |
| API | Railway service `api` (project `serio`) | **live** — https://api-production-d4df842c.up.railway.app |
| Fiber nodes | same Railway container, loopback | **live** — client `:8227`, relay `:8237`, worker `:8247` |
| Node stores | Railway volume `api-volume` → `/data` | seeded from a snapshot, survives redeploys |
| Database | Neon Postgres 17 (`orange-shadow-18433953`) | **live**, schema created on boot |

## 0. Local sanity

```bash
npm run restart     # builds web, restarts API + web, verifies /health and the proxy
npm run ui:test     # Playwright: dashboard, deal room, SSE, verify, claim
```

`npm run restart` exists because a stale `next start` serves an old bundle and 404s
`/api/[...path]`. Always rebuild **and** restart.

## 1. Neon (database) — done

Project **serio**, id `orange-shadow-18433953`, region `aws-us-east-1`, Postgres 17, database and
role `serio`. The pooled connection string and the seal/signing keys live in
`apps/api/.env.neon.local` (gitignored, chmod 600).

The API runs `CREATE TABLE IF NOT EXISTS` on boot. Locally, `@serio/db` uses PGlite when
`DATABASE_URL` is absent; production always uses Postgres.

## 2. Railway (API + three Fiber nodes) — done

One service, one volume, four processes:

```
Railway service api  (Dockerfile, healthcheck /health)
├── fnn client  127.0.0.1:8227   store /data/client
├── fnn relay   127.0.0.1:8237   store /data/relay
├── fnn worker  127.0.0.1:8247   store /data/worker
└── Hono API    $PORT (8080)     proxies nothing, talks to the two node RPCs
```

`infra/fiber/entrypoint.sh` starts the nodes, waits for each RPC, then `exec`s the API so Railway
sees one process tree and one healthcheck.

### Why the nodes stay on loopback

Channels are identified by peer addresses. The stores were created with peers at
`127.0.0.1:8238` and `127.0.0.1:8248`, so starting the container on the same ports reconnects the
existing channels instead of forcing new ones. The node identities (pubkeys) are unchanged:

```
client 0306fc28…a4d953
relay  03fa69d4…2d54d8
worker 033bec28…794a2
```

### Environment variables

| Name | Value |
|---|---|
| `DATABASE_URL` | Neon pooled connection string |
| `PREIMAGE_SEAL_KEY` | 32-byte hex, AES-256-GCM |
| `CREDENTIAL_SIGNING_KEY` | 32-byte hex, ed25519 |
| `FIBER_SECRET_KEY_PASSWORD` | passphrase for the node key files |
| `SANDBOX_PAY` | `true` — the API pays from the client node |
| `ALLOW_DEV_SESSIONS` | `true` for the judged demo; unset in a real deployment |
| `FX_RATES` | optional JSON of indicative rates, e.g. `{"CKB-RUSD":"0.42"}` |
| `WEB_ORIGIN` | `https://serio.iamsolution.dev` |
| `CLIENT_RPC` | `http://127.0.0.1:8227` |
| `WORKER_RPC` | `http://127.0.0.1:8247` |

### Deploy

```bash
railway link -p serio -s api -e production
railway up --ci -s api
```

`/v1/dev/session` is disabled whenever `NODE_ENV=production` unless `ALLOW_DEV_SESSIONS=true`.
The demo deployment sets it explicitly; a production deployment should not.

### Anchoring a credential (operator)

The signing key stays in the operator's `ckb-cli` keystore, never in the container:

```bash
CKB_KEYSTORE_PASSWORD=… node scripts/anchor-credential.mjs \
  --api https://serio.iamsolution.dev/api \
  --id <credential-id> --token <session-token> \
  --from-account 0x<lock-arg> --to-address ckt1… --capacity 100
```

The script fetches the digest, sends `wallet transfer --to-data 0x<digest>`, then posts the tx hash;
the API confirms it through CKB RPC before showing it as committed.

`railway.json` intentionally has **no** `startCommand`; the Dockerfile `CMD` runs
`serio-entrypoint`, which is what starts the nodes.

### Seeding node stores (only when moving nodes)

The stores are not in git and not in the image. They are uploaded once to the volume:

```bash
# stop the local nodes first, then snapshot them
bash infra/fiber/scripts/stop-all.sh
tar czf infra/fiber/seed/nodes.tar.gz -C infra/fiber/nodes .

railway volume files -v <volume-id> upload ./infra/fiber/seed/nodes.tar.gz /nodes.tar.gz
railway redeploy -y     # entrypoint extracts, deletes the tarball, starts the nodes
```

The entrypoint removes `/data/{client,relay,worker}` before extracting, so re-uploading a newer
snapshot replaces the stores cleanly. Logs: `railway logs -s api`, or
`railway ssh -- tail -50 /data/client.log`.

## 3. Cloudflare (frontend) — done

`apps/web/wrangler.jsonc` binds `API_ORIGIN` and the custom domain, so a plain deploy is enough:

```bash
cd apps/web && npx wrangler deploy          # or, from the root:
API_ORIGIN='https://api-production-d4df842c.up.railway.app' npm run deploy:web
```

`apps/web/src/app/api/[...path]/route.ts` proxies same-origin `/api/*` to `API_ORIGIN`, streaming
SSE through unchanged. Do **not** set `NEXT_PUBLIC_API_URL`; there is no CORS surface by design.

Custom domain: `serio.iamsolution.dev` (zone active in the Cloudflare account).

## 4. Smoke test

```bash
curl -s https://serio.iamsolution.dev/api/health
```

Expected: `{"ok":true,"db":true,"nodes":{"client":{"ok":true,…},"worker":{"ok":true,…}},"sandboxPay":true}`.

Then run a real escrow against production:

```bash
# create sessions, project, fund → pay → deliver → approve, then verify the credential
node /tmp/opencode/prod-e2e.mjs    # or `npm run api:test` against the local API
```

Verified on 2026-12-03 against the deployed stack: `locked` → `released`, payment hash
`0x1e22bc10…6f26`, credential signature valid.

## 5. Screenshots

`docs/screens/*` are captured from the deployed app, not a local build:

```bash
node /tmp/opencode/prod-shots.mjs
```

The script drives the public URL, creates the demo project through the public API and writes the
dashboard, deal room, income, verify, claim and landing images.
