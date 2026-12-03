import { desc, eq } from "drizzle-orm";
import { credentials, db, type Credential, type User } from "@serio/db";
import {
  canonicalize,
  sha256Hex,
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

/** The value written on chain: SHA-256 over the canonical payload, signature and issuer key. */
export function anchorDigest(row: Credential): string {
  return sha256Hex(
    canonicalize({
      payload: row.payload,
      signature: row.signature,
      publicKey: row.publicKey,
    }),
  );
}

async function ckbRpc<T>(method: string, params: unknown[]): Promise<T> {
  const response = await fetch(config.ckbRpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: 1, jsonrpc: "2.0", method, params }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await response.json()) as { result?: T; error?: { message: string } };
  if (data.error) throw new Error(`ckb ${method}: ${data.error.message}`);
  if (data.result === undefined) throw new Error(`ckb ${method}: empty result`);
  return data.result;
}

type CkbTransaction = {
  transaction: { outputs_data: string[] };
  tx_status: { status: string };
};

/** Read the anchor from chain and confirm the digest is in an output's data field. */
export async function readAnchor(txHash: string) {
  const tx = await ckbRpc<CkbTransaction>("get_transaction", [txHash]);
  const digests = tx.transaction.outputs_data.map((data) => data.toLowerCase());
  return {
    txHash,
    confirmed: tx.tx_status.status === "committed",
    status: tx.tx_status.status,
    digests,
  };
}

/** The digest an operator must write on chain, plus the current anchor if any. */
export async function anchorInfo(user: User, id: string) {
  if (!isUuid(id)) throw new Error("credential not found");
  const [row] = await db.select().from(credentials).where(eq(credentials.id, id)).limit(1);
  if (!row) throw new Error("credential not found");
  if (row.subjectId !== user.id) throw new Error("forbidden");
  return { credentialId: row.id, digest: anchorDigest(row), anchor: await anchorOf(row) };
}

export async function anchorCredential(user: User, id: string, txHash: string) {
  if (!isUuid(id)) throw new Error("credential not found");
  const [row] = await db.select().from(credentials).where(eq(credentials.id, id)).limit(1);
  if (!row) throw new Error("credential not found");
  if (row.subjectId !== user.id) throw new Error("forbidden");

  const digest = anchorDigest(row);
  const chain = await readAnchor(txHash);
  if (!chain.digests.includes(`0x${digest}`)) {
    throw new Error("the transaction does not carry this credential's digest");
  }

  const [updated] = await db
    .update(credentials)
    .set({ anchorDigest: digest, anchorTx: txHash, anchoredAt: new Date() })
    .where(eq(credentials.id, id))
    .returning();

  return {
    credentialId: updated.id,
    digest,
    anchor: { txHash, confirmed: chain.confirmed, status: chain.status },
  };
}

export async function anchorOf(row: Credential) {
  if (!row.anchorTx) return null;
  const digest = row.anchorDigest ?? anchorDigest(row);
  try {
    const chain = await readAnchor(row.anchorTx);
    return {
      digest,
      txHash: row.anchorTx,
      confirmed: chain.confirmed,
      status: chain.status,
      explorer: `${config.ckbExplorer}/transaction/${row.anchorTx}`,
    };
  } catch {
    return {
      digest,
      txHash: row.anchorTx,
      confirmed: false,
      status: "unavailable",
      explorer: `${config.ckbExplorer}/transaction/${row.anchorTx}`,
    };
  }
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
    anchorTx: row.anchorTx,
    anchorDigest: row.anchorDigest,
    anchoredAt: row.anchoredAt,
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
    anchor: await anchorOf(row),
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
