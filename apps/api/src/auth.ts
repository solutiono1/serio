import { and, eq, gt } from "drizzle-orm";
import type { MiddlewareHandler } from "hono";
import { db, sessions, users, type User } from "@serio/db";
import { randomToken, sha256Hex } from "@serio/shared";
import { config } from "./config";

export type SessionInfo = {
  id: string;
  scope: string;
  credentialId: string | null;
  wallet: string | null;
};

export type AppEnv = {
  Variables: { user: User; session: SessionInfo; tokenHash: string };
};

export type IssueSessionOptions = {
  scope?: "dev" | "passkey";
  credentialId?: string | null;
  wallet?: string | null;
  ttlHours?: number;
};

/** Mint a session token for an existing user. The raw token is returned once and never stored. */
export async function issueSession(
  user: User,
  options: IssueSessionOptions = {},
): Promise<{ token: string; user: User; session: SessionInfo }> {
  const token = randomToken();
  const expiresAt = new Date(
    Date.now() + (options.ttlHours ?? config.sessionTtlHours) * 60 * 60 * 1000,
  );
  const [row] = await db
    .insert(sessions)
    .values({
      tokenHash: sha256Hex(token),
      userId: user.id,
      scope: options.scope ?? "dev",
      credentialId: options.credentialId ?? null,
      wallet: options.wallet ?? null,
      expiresAt,
    })
    .returning();

  return {
    token,
    user,
    session: {
      id: row.id,
      scope: row.scope,
      credentialId: row.credentialId,
      wallet: row.wallet,
    },
  };
}

export async function createSession(
  handle: string,
  role = "client",
): Promise<{ token: string; user: User; session: SessionInfo }> {
  const [user] = await db
    .insert(users)
    .values({ handle, role })
    .onConflictDoUpdate({ target: users.handle, set: { role } })
    .returning();
  return issueSession(user, { scope: "dev" });
}

async function sessionForToken(token: string) {
  if (!token) return null;
  const rows = await db
    .select({ user: users, session: sessions })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.tokenHash, sha256Hex(token)),
        gt(sessions.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

export const requireUser: MiddlewareHandler<AppEnv> = async (c, next) => {
  const header = c.req.header("authorization") ?? "";
  const token = header.replace(/^Bearer\s+/i, "");
  const row = await sessionForToken(token);
  if (!row) return c.json({ error: "unauthorized" }, 401);
  c.set("user", row.user);
  c.set("session", {
    id: row.session.id,
    scope: row.session.scope,
    credentialId: row.session.credentialId,
    wallet: row.session.wallet,
  });
  c.set("tokenHash", sha256Hex(token));
  await next();
};

/**
 * Money-moving endpoints require a verified passkey session in production. Development sessions
 * stay usable when `ALLOW_DEV_SESSIONS` is on (default in local dev), so the e2e suite can run.
 */
export const requireVerified: MiddlewareHandler<AppEnv> = async (c, next) => {
  const session = c.get("session");
  const allowDev = (process.env.ALLOW_DEV_SESSIONS ?? (process.env.NODE_ENV === "production" ? "false" : "true")) === "true";
  if (session.scope !== "passkey" && !allowDev) {
    return c.json(
      { error: "A passkey session is required for this action.", code: "passkey_required" },
      403,
    );
  }
  await next();
};
