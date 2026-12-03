import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import {
  drizzle as drizzlePostgres,
  type NodePgDatabase,
} from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import * as schema from "./schema";

const DDL = `
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  handle text NOT NULL UNIQUE,
  role text NOT NULL DEFAULT 'client',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES users(id),
  worker_id uuid REFERENCES users(id),
  title text NOT NULL,
  currency text NOT NULL DEFAULT 'CKB',
  total_amount text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  idx integer NOT NULL,
  title text NOT NULL,
  amount text NOT NULL,
  state text NOT NULL DEFAULT 'draft',
  UNIQUE(project_id, idx)
);
CREATE TABLE IF NOT EXISTS escrows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  milestone_id uuid NOT NULL UNIQUE REFERENCES milestones(id) ON DELETE CASCADE,
  payment_hash text NOT NULL UNIQUE,
  invoice text NOT NULL,
  amount text NOT NULL,
  state text NOT NULL DEFAULT 'funded',
  preimage_ct text NOT NULL,
  preimage_iv text NOT NULL,
  preimage_tag text NOT NULL,
  expires_at timestamptz,
  funded_at timestamptz,
  released_at timestamptz,
  refunded_at timestamptz,
  payout_payment_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  escrow_id uuid NOT NULL REFERENCES escrows(id) ON DELETE CASCADE,
  fiber_payment_hash text,
  direction text NOT NULL,
  amount text NOT NULL,
  fee text,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES users(id),
  issuer_id uuid REFERENCES users(id),
  period_start timestamptz NOT NULL,
  period_end timestamptz NOT NULL,
  total text NOT NULL,
  count integer NOT NULL,
  currency text NOT NULL,
  payload jsonb NOT NULL,
  signature text NOT NULL,
  public_key text NOT NULL,
  anchor_digest text,
  anchor_tx text,
  anchored_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE,
  escrow_id uuid NOT NULL REFERENCES escrows(id) ON DELETE CASCADE,
  redeemed_by uuid REFERENCES users(id),
  redeemed_at timestamptz,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity text NOT NULL,
  entity_id text NOT NULL,
  action text NOT NULL,
  payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS idempotency (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  response jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS passkeys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  credential_id text NOT NULL UNIQUE,
  public_key text NOT NULL,
  counter integer NOT NULL DEFAULT 0,
  transports text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);
CREATE TABLE IF NOT EXISTS webauthn_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge text NOT NULL UNIQUE,
  kind text NOT NULL,
  handle text NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS node_rpc text;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS scope text NOT NULL DEFAULT 'dev';
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS credential_id text;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS wallet text;
CREATE TABLE IF NOT EXISTS fx_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  maker_id uuid NOT NULL REFERENCES users(id),
  from_asset text NOT NULL,
  to_asset text NOT NULL,
  from_amount text NOT NULL,
  to_amount text NOT NULL,
  rate text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS fx_swaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id uuid NOT NULL REFERENCES fx_quotes(id),
  maker_id uuid NOT NULL REFERENCES users(id),
  taker_id uuid NOT NULL REFERENCES users(id),
  from_asset text NOT NULL,
  to_asset text NOT NULL,
  from_amount text NOT NULL,
  to_amount text NOT NULL,
  payment_hash text NOT NULL,
  preimage_sealed text NOT NULL,
  maker_invoice text NOT NULL,
  taker_invoice text NOT NULL,
  state text NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  settled_at timestamptz
);
CREATE TABLE IF NOT EXISTS payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  corridor text NOT NULL,
  amount_ckb text NOT NULL,
  local_currency text NOT NULL,
  local_amount text NOT NULL,
  rate text NOT NULL,
  fee_bps integer NOT NULL,
  fee_ckb text NOT NULL,
  account_name text NOT NULL,
  account_number text NOT NULL,
  state text NOT NULL DEFAULT 'sandbox_queued',
  reference text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE credentials ADD COLUMN IF NOT EXISTS anchor_digest text;
ALTER TABLE credentials ADD COLUMN IF NOT EXISTS anchor_tx text;
ALTER TABLE credentials ADD COLUMN IF NOT EXISTS anchored_at timestamptz;
CREATE INDEX IF NOT EXISTS idx_milestones_project ON milestones(project_id);
CREATE INDEX IF NOT EXISTS idx_payouts_user ON payouts(user_id);
CREATE INDEX IF NOT EXISTS idx_passkeys_user ON passkeys(user_id);
CREATE INDEX IF NOT EXISTS idx_challenges_challenge ON webauthn_challenges(challenge);
CREATE INDEX IF NOT EXISTS idx_escrows_state ON escrows(state);
CREATE INDEX IF NOT EXISTS idx_events_entity ON events(entity, entity_id);
`;

const connectionString = process.env.DATABASE_URL;
const dataDir = process.env.PGLITE_DIR ?? ".data/pglite";

let pool: Pool | null = null;
let pglite: PGlite | null = null;

if (connectionString) {
  pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    max: 5,
  });
} else {
  mkdirSync(dirname(dataDir), { recursive: true });
  pglite = new PGlite(dataDir);
}

/**
 * Drizzle over Neon/Postgres when DATABASE_URL is set, PGlite otherwise.
 * The runtime API is identical; the cast keeps one type at the call sites.
 */
export const db: NodePgDatabase<typeof schema> = (pool
  ? drizzlePostgres(pool, { schema })
  : drizzlePglite(pglite!, { schema })) as unknown as NodePgDatabase<
  typeof schema
>;

let migrated = false;

export async function migrate(): Promise<void> {
  if (migrated) return;
  if (pool) await pool.query(DDL);
  else await pglite!.exec(DDL);
  migrated = true;
}

export async function closeDb(): Promise<void> {
  if (pool) await pool.end();
  else await pglite?.close();
}

export { pool, pglite };
export * from "./schema";
