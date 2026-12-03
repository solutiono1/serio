import { desc, eq } from "drizzle-orm";
import { credentials, db, type Credential, type User } from "@serio/db";
import {
  signPayload,
  verifyPayload,
  type CredentialPayload,
} from "@serio/shared";
import { config } from "../config";
import { listReleasedForPeriod } from "./escrow";
import { isUuid } from "../validate";

export function formatCkb(shannons: string | bigint): string {
  const value = BigInt(shannons);
  const whole = value / 100_000_000n;
  const fraction = (value % 100_000_000n).toString().padStart(8, "0");
  return `${whole}.${fraction}`;
}

function view(row: Credential) {
  const payload = row.payload as CredentialPayload;
  return {
    id: row.id,
    payload,
    total: payload.total,
    count: payload.count,
    currency: row.currency,
    signature: row.signature,
    publicKey: row.publicKey,
    createdAt: row.createdAt,
  };
}

export async function issueCredential(user: User, fromIso: string, toIso: string) {
  const from = new Date(fromIso);
  const to = new Date(toIso);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    throw new Error("invalid period");
  }
  if (to <= from) throw new Error("period end must be after start");

  const rows = await listReleasedForPeriod(user.id, from, to);
  const totalShannons = rows.reduce(
    (sum, row) => sum + BigInt(row.escrow.amount),
    0n,
  );

  const payload: CredentialPayload = {
    v: 1,
    issuer: "serio",
    subject: user.handle,
    period: { from: from.toISOString(), to: to.toISOString() },
    total: formatCkb(totalShannons),
    count: rows.length,
    currency: "CKB",
    issued_at: new Date().toISOString(),
  };
  const { signature, publicKey } = signPayload(
    payload,
    config.credentialSigningKey,
  );

  const [row] = await db
    .insert(credentials)
    .values({
      subjectId: user.id,
      periodStart: from,
      periodEnd: to,
      total: payload.total,
      count: payload.count,
      currency: payload.currency,
      payload,
      signature,
      publicKey,
    })
    .returning();
  return view(row);
}

export async function verifyCredential(id: string) {
  if (!isUuid(id)) return null;
  const [row] = await db
    .select()
    .from(credentials)
    .where(eq(credentials.id, id))
    .limit(1);
  if (!row) return null;
  const payload = row.payload as CredentialPayload;
  const valid = verifyPayload(payload, row.signature, row.publicKey);
  return {
    valid,
    credentialId: row.id,
    ...payload,
    signature: row.signature,
    publicKey: row.publicKey,
    issuedAt: row.createdAt,
  };
}

export async function listCredentials(user: User) {
  const rows = await db
    .select()
    .from(credentials)
    .where(eq(credentials.subjectId, user.id))
    .orderBy(desc(credentials.createdAt));
  return rows.map(view);
}
