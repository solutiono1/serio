import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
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
CREATE INDEX IF NOT EXISTS idx_milestones_project ON milestones(project_id);
CREATE INDEX IF NOT EXISTS idx_escrows_state ON escrows(state);
CREATE INDEX IF NOT EXISTS idx_events_entity ON events(entity, entity_id);
`;

const dataDir = process.env.PGLITE_DIR ?? ".data/pglite";
mkdirSync(dirname(dataDir), { recursive: true });
export const pg = new PGlite(dataDir);
export const db = drizzle(pg, { schema });

let migrated = false;

export async function migrate(): Promise<void> {
  if (migrated) return;
  await pg.exec(DDL);
  migrated = true;
}

export * from "./schema";
