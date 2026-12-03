import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  handle: text("handle").notNull(),
  role: text("role").notNull().default("client"),
  /** A worker's own Fiber node RPC. When set, invoices are created and settled there. */
  nodeRpc: text("node_rpc"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("users_handle_key").on(table.handle)]);

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  tokenHash: text("token_hash").notNull(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  /** "passkey" for WebAuthn sessions, "dev" for the development seam. */
  scope: text("scope").notNull().default("dev"),
  /** Credential that authenticated this session, when scope is "passkey". */
  credentialId: text("credential_id"),
  /** Wallet this session is bound to, when the user has connected one. */
  wallet: text("wallet"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("sessions_token_hash_key").on(table.tokenHash)]);

export const passkeys = pgTable("passkeys", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  credentialId: text("credential_id").notNull(),
  /** COSE public key, base64url. */
  publicKey: text("public_key").notNull(),
  counter: integer("counter").notNull().default(0),
  transports: text("transports"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("passkeys_credential_id_key").on(table.credentialId),
  index("passkeys_user_idx").on(table.userId),
]);

export const webauthnChallenges = pgTable("webauthn_challenges", {
  id: uuid("id").primaryKey().defaultRandom(),
  challenge: text("challenge").notNull(),
  /** "register" or "login". */
  kind: text("kind").notNull(),
  handle: text("handle").notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("webauthn_challenges_challenge_key").on(table.challenge)]);

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => users.id),
  workerId: uuid("worker_id").references(() => users.id),
  title: text("title").notNull(),
  currency: text("currency").notNull().default("CKB"),
  totalAmount: text("total_amount").notNull(),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const milestones = pgTable("milestones", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  idx: integer("idx").notNull(),
  title: text("title").notNull(),
  amount: text("amount").notNull(),
  state: text("state").notNull().default("draft"),
}, (table) => [uniqueIndex("milestones_project_idx_key").on(table.projectId, table.idx)]);

export const escrows = pgTable("escrows", {
  id: uuid("id").primaryKey().defaultRandom(),
  milestoneId: uuid("milestone_id")
    .notNull()
    .references(() => milestones.id, { onDelete: "cascade" }),
  paymentHash: text("payment_hash").notNull(),
  invoice: text("invoice").notNull(),
  amount: text("amount").notNull(),
  state: text("state").notNull().default("funded"),
  preimageCt: text("preimage_ct").notNull(),
  preimageIv: text("preimage_iv").notNull(),
  preimageTag: text("preimage_tag").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  fundedAt: timestamp("funded_at", { withTimezone: true }),
  releasedAt: timestamp("released_at", { withTimezone: true }),
  refundedAt: timestamp("refunded_at", { withTimezone: true }),
  payoutPaymentHash: text("payout_payment_hash"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("escrows_milestone_id_key").on(table.milestoneId),
  uniqueIndex("escrows_payment_hash_key").on(table.paymentHash),
  index("escrows_state_idx").on(table.state),
]);

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  escrowId: uuid("escrow_id")
    .notNull()
    .references(() => escrows.id, { onDelete: "cascade" }),
  fiberPaymentHash: text("fiber_payment_hash"),
  direction: text("direction").notNull(),
  amount: text("amount").notNull(),
  fee: text("fee"),
  status: text("status").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const credentials = pgTable("credentials", {
  id: uuid("id").primaryKey().defaultRandom(),
  subjectId: uuid("subject_id")
    .notNull()
    .references(() => users.id),
  issuerId: uuid("issuer_id").references(() => users.id),
  periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
  periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
  total: text("total").notNull(),
  count: integer("count").notNull(),
  currency: text("currency").notNull(),
  payload: jsonb("payload").notNull(),
  signature: text("signature").notNull(),
  publicKey: text("public_key").notNull(),
  /** SHA-256 of the canonical credential document, the value written into a CKB cell. */
  anchorDigest: text("anchor_digest"),
  /** CKB transaction that carries the digest in an output's data field. */
  anchorTx: text("anchor_tx"),
  anchoredAt: timestamp("anchored_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const claims = pgTable("claims", {
  id: uuid("id").primaryKey().defaultRandom(),
  tokenHash: text("token_hash").notNull(),
  escrowId: uuid("escrow_id")
    .notNull()
    .references(() => escrows.id, { onDelete: "cascade" }),
  redeemedBy: uuid("redeemed_by").references(() => users.id),
  redeemedAt: timestamp("redeemed_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("claims_token_hash_key").on(table.tokenHash)]);

export const events = pgTable("events", {
  id: uuid("id").primaryKey().defaultRandom(),
  entity: text("entity").notNull(),
  entityId: text("entity_id").notNull(),
  action: text("action").notNull(),
  payload: jsonb("payload"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("events_entity_idx").on(table.entity, table.entityId)]);

export const idempotency = pgTable("idempotency", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull(),
  response: jsonb("response").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("idempotency_key_key").on(table.key)]);

export type User = typeof users.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Milestone = typeof milestones.$inferSelect;
export type Escrow = typeof escrows.$inferSelect;
export type Credential = typeof credentials.$inferSelect;

/** Indicative FX quote. Rates are operator-supplied; this is not a market data feed. */
export const fxQuotes = pgTable("fx_quotes", {
  id: uuid("id").primaryKey().defaultRandom(),
  makerId: uuid("maker_id")
    .notNull()
    .references(() => users.id),
  fromAsset: text("from_asset").notNull(),
  toAsset: text("to_asset").notNull(),
  fromAmount: text("from_amount").notNull(),
  toAmount: text("to_amount").notNull(),
  rate: text("rate").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * A two-leg swap. Both hold invoices carry the same payment hash, so the single preimage settles
 * both legs. Settlement is idempotent and can be retried; there is no state where one side can
 * take the other's funds without revealing the preimage.
 */
export const fxSwaps = pgTable("fx_swaps", {
  id: uuid("id").primaryKey().defaultRandom(),
  quoteId: uuid("quote_id")
    .notNull()
    .references(() => fxQuotes.id),
  makerId: uuid("maker_id")
    .notNull()
    .references(() => users.id),
  takerId: uuid("taker_id")
    .notNull()
    .references(() => users.id),
  fromAsset: text("from_asset").notNull(),
  toAsset: text("to_asset").notNull(),
  fromAmount: text("from_amount").notNull(),
  toAmount: text("to_amount").notNull(),
  paymentHash: text("payment_hash").notNull(),
  preimageSealed: text("preimage_sealed").notNull(),
  makerInvoice: text("maker_invoice").notNull(),
  takerInvoice: text("taker_invoice").notNull(),
  /** open → settling → settled | cancelled */
  state: text("state").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  settledAt: timestamp("settled_at", { withTimezone: true }),
});

/** Off-ramp payout. The adapter is the partner boundary; only the sandbox adapter ships. */
export const payouts = pgTable("payouts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  corridor: text("corridor").notNull(),
  amountCkb: text("amount_ckb").notNull(),
  localCurrency: text("local_currency").notNull(),
  localAmount: text("local_amount").notNull(),
  rate: text("rate").notNull(),
  feeBps: integer("fee_bps").notNull(),
  feeCkb: text("fee_ckb").notNull(),
  accountName: text("account_name").notNull(),
  accountNumber: text("account_number").notNull(),
  state: text("state").notNull().default("sandbox_queued"),
  reference: text("reference").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type FxQuote = typeof fxQuotes.$inferSelect;
export type FxSwap = typeof fxSwaps.$inferSelect;
export type Payout = typeof payouts.$inferSelect;
