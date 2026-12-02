# Serio

**Escrow that can't be frozen.**

Serio is a non-custodial escrow and instant payout rail for cross-border contract work. A client
locks the project budget in a Fiber hold invoice before work starts. The worker verifies the funds
are committed. On approval, payment settles instantly to the worker's own wallet. The platform
coordinates; it never holds the money. Every settled payment becomes a private, portable income
credential the worker owns.

Built for the **Nervos CKB / Fiber Network** product hackathon (Dec 4–18, 2026).

## Status

Research + architecture complete. Code not started. See `internal/status-and-handoff.md`.

## Repository map

```
apps/web        Next.js 16 app (landing, onboarding, dashboard)
apps/api        Hono API + escrow engine
apps/indexer    Fiber event indexer + schedulers
packages/db     Postgres schema (Drizzle)
packages/shared types + credential signing
infra/fiber     node configs + docker-compose
internal/       product, research, ops docs — start here
```

## Quickstart (target)

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run dev            # web :3000, api :8787
docker compose -f infra/fiber/docker-compose.yml up   # 3 nodes
```

## Docs

Read `internal/00-SESSION-BRIEF.md` first. It is the canonical context for humans and agents.

## Honest limits

Trust-minimised (not trustless) · testnet · fiat off-ramp is a labelled mock in the MVP ·
no custom contracts (Fiber scripts only).

## License

**Proprietary — all rights reserved. Not open source.**
See [LICENSE](./LICENSE). Access does not grant a license. Named hackathon judges may be granted
temporary evaluation access in writing.
