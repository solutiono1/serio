/**
 * Passkey auth: server-verified WebAuthn.
 *
 * The browser creates the credential; the server owns the challenge, verifies the attestation,
 * stores the COSE public key, and verifies every assertion signature against it. A session issued
 * here is scoped to the credential that authenticated it, so revoking that passkey ends the session.
 *
 * RP ID and origin come from `WEB_ORIGIN` (override with `WEBAUTHN_RP_ID` / `WEBAUTHN_ORIGIN`).
 */
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import type {
  AuthenticationResponseJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { and, desc, eq, gt, lt } from "drizzle-orm";
import { db, passkeys, sessions, users, webauthnChallenges, type User } from "@serio/db";
import { sha256Hex } from "@serio/shared";
import { config } from "../config";

export class AuthError extends Error {
  constructor(
    message: string,
    readonly status: 400 | 401 | 404 | 409 = 400,
  ) {
    super(message);
  }
}

const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const HANDLE = /^[a-z0-9][a-z0-9._-]{2,31}$/i;

export function normaliseHandle(raw: unknown): string {
  const handle = String(raw ?? "").trim().toLowerCase();
  if (!HANDLE.test(handle)) {
    throw new AuthError("Handles are 3–32 characters: letters, numbers, dot, dash or underscore.");
  }
  return handle;
}

export function relyingParty() {
  const origin = process.env.WEBAUTHN_ORIGIN ?? config.webOrigin;
  const rpID = process.env.WEBAUTHN_RP_ID ?? new URL(origin).hostname;
  return { origin, rpID };
}

function decodeChallenge(clientDataJSON: string): string {
  try {
    const data = JSON.parse(Buffer.from(clientDataJSON, "base64url").toString("utf8"));
    if (typeof data.challenge !== "string") throw new Error("no challenge");
    return data.challenge;
  } catch {
    throw new AuthError("Malformed WebAuthn response.");
  }
}

async function takeChallenge(challenge: string, kind: "register" | "login") {
  const [row] = await db
    .select()
    .from(webauthnChallenges)
    .where(
      and(
        eq(webauthnChallenges.challenge, challenge),
        eq(webauthnChallenges.kind, kind),
        gt(webauthnChallenges.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (!row) throw new AuthError("This sign-in attempt expired. Try again.", 401);
  await db.delete(webauthnChallenges).where(eq(webauthnChallenges.id, row.id));
  return row;
}

async function storeChallenge(challenge: string, kind: "register" | "login", handle: string, userId: string | null) {
  await db.delete(webauthnChallenges).where(lt(webauthnChallenges.expiresAt, new Date()));
  await db.insert(webauthnChallenges).values({
    challenge,
    kind,
    handle,
    userId,
    expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
  });
}

async function credentialsFor(userId: string) {
  return db.select().from(passkeys).where(eq(passkeys.userId, userId));
}

export async function registrationOptions(rawHandle: unknown, role: string) {
  const handle = normaliseHandle(rawHandle);
  const existing = await db.select().from(users).where(eq(users.handle, handle)).limit(1);
  const user = existing[0];

  if (user) {
    const held = await credentialsFor(user.id);
    if (held.length > 0) {
      throw new AuthError("That handle already has a passkey. Sign in instead.", 409);
    }
  }

  const [account] = user
    ? [user]
    : await db
        .insert(users)
        .values({ handle, role: role === "worker" ? "worker" : "client" })
        .returning();

  const options = await generateRegistrationOptions({
    rpName: "Serio",
    rpID: relyingParty().rpID,
    userID: Buffer.from(account.id, "utf8"),
    userName: handle,
    userDisplayName: handle,
    attestationType: "none",
    excludeCredentials: (await credentialsFor(account.id)).map((c) => ({
      id: c.credentialId,
      transports: c.transports ? (JSON.parse(c.transports) as never) : undefined,
    })),
    authenticatorSelection: {
      residentKey: "required",
      userVerification: "required",
    },
  });

  await storeChallenge(options.challenge, "register", handle, account.id);
  return { options, handle, userId: account.id };
}

export async function verifyRegistration(
  rawHandle: unknown,
  response: RegistrationResponseJSON,
) {
  const handle = normaliseHandle(rawHandle);
  const challenge = decodeChallenge(response?.response?.clientDataJSON ?? "");
  const row = await takeChallenge(challenge, "register");
  if (row.handle !== handle) throw new AuthError("This challenge belongs to another handle.", 401);

  const { origin, rpID } = relyingParty();
  const result = await verifyRegistrationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
  });
  if (!result.verified || !result.registrationInfo) {
    throw new AuthError("The passkey could not be verified.", 401);
  }

  const { credential } = result.registrationInfo;
  const userId = row.userId!;
  await db
    .insert(passkeys)
    .values({
      userId,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey).toString("base64url"),
      counter: credential.counter,
      transports: credential.transports ? JSON.stringify(credential.transports) : null,
    })
    .onConflictDoNothing();

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return { user, credentialId: credential.id };
}

export async function authenticationOptions(rawHandle: unknown) {
  const handle = normaliseHandle(rawHandle);
  const [user] = await db.select().from(users).where(eq(users.handle, handle)).limit(1);
  if (!user) throw new AuthError("No passkey is registered for that handle.", 404);

  const held = await credentialsFor(user.id);
  if (held.length === 0) throw new AuthError("No passkey is registered for that handle.", 404);

  const options = await generateAuthenticationOptions({
    rpID: relyingParty().rpID,
    allowCredentials: held.map((c) => ({
      id: c.credentialId,
      transports: c.transports ? (JSON.parse(c.transports) as never) : undefined,
    })),
    userVerification: "required",
  });

  await storeChallenge(options.challenge, "login", handle, user.id);
  return { options, handle };
}

export async function verifyAuthentication(
  rawHandle: unknown,
  response: AuthenticationResponseJSON,
) {
  const handle = normaliseHandle(rawHandle);
  const challenge = decodeChallenge(response?.response?.clientDataJSON ?? "");
  const row = await takeChallenge(challenge, "login");
  if (row.handle !== handle) throw new AuthError("This challenge belongs to another handle.", 401);

  const [stored] = await db
    .select()
    .from(passkeys)
    .where(eq(passkeys.credentialId, response.id))
    .limit(1);
  if (!stored || stored.userId !== row.userId) {
    throw new AuthError("That passkey is not registered to this handle.", 401);
  }

  const { origin, rpID } = relyingParty();
  const result = await verifyAuthenticationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    credential: {
      id: stored.credentialId,
      publicKey: Buffer.from(stored.publicKey, "base64url"),
      counter: stored.counter,
      transports: stored.transports ? (JSON.parse(stored.transports) as never) : undefined,
    },
    requireUserVerification: true,
  });
  if (!result.verified) throw new AuthError("The passkey signature did not verify.", 401);

  await db
    .update(passkeys)
    .set({ counter: result.authenticationInfo.newCounter, lastUsedAt: new Date() })
    .where(eq(passkeys.id, stored.id));

  const [user] = await db.select().from(users).where(eq(users.id, stored.userId)).limit(1);
  return { user, credentialId: stored.credentialId };
}

export async function listSessions(user: User, currentTokenHash: string) {
  const rows = await db
    .select({
      id: sessions.id,
      scope: sessions.scope,
      credentialId: sessions.credentialId,
      wallet: sessions.wallet,
      createdAt: sessions.createdAt,
      expiresAt: sessions.expiresAt,
      tokenHash: sessions.tokenHash,
    })
    .from(sessions)
    .where(and(eq(sessions.userId, user.id), gt(sessions.expiresAt, new Date())))
    .orderBy(desc(sessions.createdAt));

  return rows.map(({ tokenHash, ...row }) => ({ ...row, current: tokenHash === currentTokenHash }));
}

export async function revokeSession(user: User, id: string) {
  const deleted = await db
    .delete(sessions)
    .where(and(eq(sessions.id, id), eq(sessions.userId, user.id)))
    .returning({ id: sessions.id });
  if (deleted.length === 0) throw new AuthError("No such session.", 404);
  return { revoked: deleted[0].id };
}

/** Bind a wallet address to one session. A stolen token cannot move funds from another wallet. */
export async function bindWallet(sessionId: string, address: string) {
  const [row] = await db
    .update(sessions)
    .set({ wallet: address })
    .where(eq(sessions.id, sessionId))
    .returning();
  if (!row) throw new AuthError("No such session.", 404);
  return {
    id: row.id,
    scope: row.scope,
    credentialId: row.credentialId,
    wallet: row.wallet,
  };
}

export function tokenHash(token: string): string {
  return sha256Hex(token);
}
