import { and, eq, gt } from "drizzle-orm";
import type { MiddlewareHandler } from "hono";
import { db, sessions, users, type User } from "@serio/db";
import { randomToken, sha256Hex } from "@serio/shared";
import { config } from "./config";

export type AppEnv = { Variables: { user: User } };

export async function createSession(
  handle: string,
  role = "client",
): Promise<{ token: string; user: User }> {
  const [user] = await db
    .insert(users)
    .values({ handle, role })
    .onConflictDoUpdate({ target: users.handle, set: { role } })
    .returning();

  const token = randomToken();
  const expiresAt = new Date(
    Date.now() + config.sessionTtlHours * 60 * 60 * 1000,
  );
  await db.insert(sessions).values({
    tokenHash: sha256Hex(token),
    userId: user.id,
    expiresAt,
  });
  return { token, user };
}

async function userForToken(token: string): Promise<User | null> {
  if (!token) return null;
  const rows = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.tokenHash, sha256Hex(token)),
        gt(sessions.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return rows[0]?.user ?? null;
}

export const requireUser: MiddlewareHandler<AppEnv> = async (c, next) => {
  const header = c.req.header("authorization") ?? "";
  const token = header.replace(/^Bearer\s+/i, "");
  const user = await userForToken(token);
  if (!user) return c.json({ error: "unauthorized" }, 401);
  c.set("user", user);
  await next();
};
