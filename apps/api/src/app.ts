import { Hono } from "hono";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, users } from "@serio/db";
import { config } from "./config";
import { FiberError, fiber } from "./fiber";
import { createSession, issueSession, requireUser, type AppEnv } from "./auth";
import {
  AuthError,
  authenticationOptions,
  listSessions,
  bindWallet,
  registrationOptions,
  revokeSession,
  verifyAuthentication,
  verifyRegistration,
} from "./services/passkey";
import { subscribe } from "./sse";
import {
  approveMilestone,
  createProject,
  deliverMilestone,
  EscrowError,
  fundMilestone,
  getEscrow,
  getProject,
  listProjects,
  payEscrow,
  rejectMilestone,
  syncEscrow,
} from "./services/escrow";
import {
  anchorCredential,
  anchorInfo,
  issueCredential,
  listCredentials,
  verifyCredential,
} from "./services/credential";
import {
  createQuote,
  createSwap,
  FxError,
  fundSwap,
  getSwap,
  listSwaps,
  settleSwap,
} from "./services/fx";
import {
  CORRIDORS,
  CorridorError,
  createPayout,
  listPayouts,
  quotePayout,
} from "./services/corridor";
import { ASSET_SYMBOLS, assetFor } from "@serio/shared";
import { createClaim, previewClaim, redeemClaim } from "./services/claim";

export const app = new Hono<AppEnv>();

app.use(
  "*",
  cors({
    origin: [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      process.env.WEB_ORIGIN ?? "http://localhost:3000",
    ],
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "OPTIONS"],
  }),
);

async function body(c: { req: { json: () => Promise<unknown> } }) {
  try {
    return await c.req.json();
  } catch {
    throw new EscrowError("invalid JSON body", 400);
  }
}

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new EscrowError(
      result.error.issues
        .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
        .join("; "),
      400,
    );
  }
  return result.data;
}

const sessionSchema = z.object({
  handle: z.string().min(2).max(64),
  role: z.enum(["client", "worker", "lender"]).optional(),
});

const milestoneSchema = z.object({
  title: z.string().min(1).max(120),
  amount: z.string().regex(/^\d+$/, "amount is shannons (digits only)"),
});

const projectSchema = z.object({
  title: z.string().min(1).max(120),
  workerHandle: z.string().min(2).max(64).optional(),
  currency: z.enum(["CKB", "RUSD"]).optional(),
  milestones: z.array(milestoneSchema).min(1).max(10),
});

const periodSchema = z.object({
  from: z.string().refine((value) => !Number.isNaN(Date.parse(value)), "invalid from"),
  to: z.string().refine((value) => !Number.isNaN(Date.parse(value)), "invalid to"),
});

const claimSchema = z.object({ escrowId: z.string().uuid() });

app.get("/health", async (c) => {
  let dbUp = false;
  try {
    await db.execute(sql`select 1`);
    dbUp = true;
  } catch {
    dbUp = false;
  }
  const probe = async (url: string) => {
    try {
      const info = await fiber.nodeInfo(url);
      return { ok: true, version: info.version, pubkey: info.pubkey };
    } catch (error) {
      return { ok: false, error: (error as Error).message };
    }
  };
  const [client, worker] = await Promise.all([
    probe(config.clientRpc),
    probe(config.workerRpc),
  ]);
  return c.json({
    ok: dbUp && client.ok && worker.ok,
    db: dbUp,
    nodes: { client, worker },
    sandboxPay: config.sandboxPay,
  });
});

app.post("/v1/dev/session", async (c) => {
  const allowDev =
    (process.env.ALLOW_DEV_SESSIONS ??
      (process.env.NODE_ENV === "production" ? "false" : "true")) === "true";
  if (!allowDev) {
    return c.json({ error: "development sessions are disabled" }, 403);
  }
  const input = parse(sessionSchema, await body(c));
  const session = await createSession(input.handle, input.role ?? "client");
  return c.json(session);
});

const handleSchema = z.object({
  handle: z.string().min(2).max(64),
  role: z.enum(["client", "worker", "lender"]).optional(),
});

const registrationVerifySchema = z.object({
  handle: z.string().min(2).max(64),
  response: z.record(z.string(), z.unknown()),
});

const walletSchema = z.object({
  address: z.string().min(8).max(200),
});

app.post("/v1/auth/register/options", async (c) => {
  const input = parse(handleSchema, await body(c));
  const { options, handle, userId } = await registrationOptions(input.handle, input.role ?? "client");
  return c.json({ options, handle, userId });
});

app.post("/v1/auth/register/verify", async (c) => {
  const input = parse(registrationVerifySchema, await body(c));
  const { user, credentialId } = await verifyRegistration(
    input.handle,
    input.response as never,
  );
  const session = await issueSession(user, { scope: "passkey", credentialId });
  return c.json(session, 201);
});

app.post("/v1/auth/login/options", async (c) => {
  const input = parse(handleSchema, await body(c));
  const { options, handle } = await authenticationOptions(input.handle);
  return c.json({ options, handle });
});

app.post("/v1/auth/login/verify", async (c) => {
  const input = parse(registrationVerifySchema, await body(c));
  const { user, credentialId } = await verifyAuthentication(
    input.handle,
    input.response as never,
  );
  const session = await issueSession(user, { scope: "passkey", credentialId });
  return c.json(session, 201);
});

app.get("/v1/auth/session", requireUser, (c) => c.json(c.get("session")));

app.get("/v1/auth/sessions", requireUser, async (c) => {
  return c.json(await listSessions(c.get("user"), c.get("tokenHash")));
});

app.delete("/v1/auth/sessions/:id", requireUser, async (c) => {
  return c.json(await revokeSession(c.get("user"), c.req.param("id")));
});

app.post("/v1/auth/wallet", requireUser, async (c) => {
  const input = parse(walletSchema, await body(c));
  return c.json(await bindWallet(c.get("session").id, input.address));
});

const nodeSchema = z.object({
  rpc: z.string().min(10).max(300).regex(/^https?:\/\//, "rpc must be an http(s) URL"),
});

function nodeView(node: { pubkey?: string; version?: string; node_name?: string }) {
  return { pubkey: node.pubkey ?? null, version: node.version ?? null, name: node.node_name ?? null };
}

app.get("/v1/worker/node", requireUser, async (c) => {
  const rpc = c.get("user").nodeRpc ?? null;
  if (!rpc) return c.json({ rpc: null, node: null });
  try {
    return c.json({ rpc, node: nodeView(await fiber.nodeInfo(rpc)) });
  } catch {
    return c.json({ rpc, node: null, unreachable: true });
  }
});

app.post("/v1/worker/node", requireUser, async (c) => {
  const user = c.get("user");
  if (user.role !== "worker") {
    return c.json({ error: "Only a worker can register their own node." }, 403);
  }
  const input = parse(nodeSchema, await body(c));
  const rpc = input.rpc.replace(/\/+$/, "");
  const info = await fiber.nodeInfo(rpc);
  await db.update(users).set({ nodeRpc: rpc }).where(eq(users.id, user.id));
  return c.json({ rpc, node: nodeView(info) });
});

app.delete("/v1/worker/node", requireUser, async (c) => {
  await db.update(users).set({ nodeRpc: null }).where(eq(users.id, c.get("user").id));
  return c.json({ rpc: null, node: null });
});

const quoteSchema = z.object({
  makerHandle: z.string().min(2).max(64),
  fromAsset: z.enum(["CKB", "RUSD"]),
  toAsset: z.enum(["CKB", "RUSD"]),
  fromAmount: z.string().regex(/^\d+$/, "fromAmount is base units (digits only)"),
});

const swapSchema = z.object({ quoteId: z.string().min(1).max(64) });

const payoutQuoteSchema = z.object({
  corridor: z.string().min(2).max(4),
  amountCkb: z.string().regex(/^\d+$/, "amountCkb is shannons (digits only)"),
});

const payoutSchema = payoutQuoteSchema.extend({
  accountName: z.string().min(2).max(120),
  accountNumber: z.string().min(4).max(64),
  method: z.string().min(2).max(20).optional(),
});

const anchorSchema = z.object({ txHash: z.string().regex(/^0x[0-9a-fA-F]{64}$/, "invalid tx hash") });

app.get("/v1/assets", (c) =>
  c.json(
    ASSET_SYMBOLS.map((symbol) => {
      const asset = assetFor(symbol);
      return { symbol: asset.symbol, name: asset.name, decimals: asset.decimals, udt: asset.udt ?? null };
    }),
  ),
);

app.post("/v1/fx/quotes", requireUser, async (c) => {
  return c.json(await createQuote(c.get("user"), parse(quoteSchema, await body(c))));
});

app.post("/v1/fx/swaps", requireUser, async (c) => {
  const input = parse(swapSchema, await body(c));
  return c.json(await createSwap(c.get("user"), input.quoteId), 201);
});

app.get("/v1/fx/swaps", requireUser, async (c) => {
  return c.json(await listSwaps(c.get("user")));
});

app.get("/v1/fx/swaps/:id", requireUser, async (c) => {
  return c.json(await getSwap(c.get("user"), c.req.param("id")));
});

app.post("/v1/fx/swaps/:id/fund", requireUser, async (c) => {
  return c.json(await fundSwap(c.get("user"), c.req.param("id")));
});

app.post("/v1/fx/swaps/:id/settle", requireUser, async (c) => {
  return c.json(await settleSwap(c.get("user"), c.req.param("id")));
});

app.get("/v1/corridors", (c) => c.json(CORRIDORS));

app.post("/v1/payouts/quote", async (c) => {
  return c.json(quotePayout(parse(payoutQuoteSchema, await body(c))));
});

app.post("/v1/payouts", requireUser, async (c) => {
  return c.json(await createPayout(c.get("user"), parse(payoutSchema, await body(c))), 201);
});

app.get("/v1/payouts", requireUser, async (c) => {
  return c.json(await listPayouts(c.get("user")));
});

app.get("/v1/credentials/:id/anchor", requireUser, async (c) => {
  try {
    return c.json(await anchorInfo(c.get("user"), c.req.param("id")));
  } catch (error) {
    const message = error instanceof Error ? error.message : "anchor lookup failed";
    throw new EscrowError(
      message,
      message === "forbidden" ? 403 : message === "credential not found" ? 404 : 400,
    );
  }
});

app.post("/v1/credentials/:id/anchor", requireUser, async (c) => {
  const input = parse(anchorSchema, await body(c));
  try {
    return c.json(await anchorCredential(c.get("user"), c.req.param("id"), input.txHash));
  } catch (error) {
    const message = error instanceof Error ? error.message : "anchor failed";
    throw new EscrowError(
      message,
      message === "forbidden" ? 403 : message === "credential not found" ? 404 : 400,
    );
  }
});

app.get("/v1/me", requireUser, (c) => c.json(c.get("user")));

app.post("/v1/projects", requireUser, async (c) => {
  const input = parse(projectSchema, await body(c));
  const project = await createProject(c.get("user"), input);
  return c.json(project, 201);
});

app.get("/v1/projects", requireUser, async (c) => {
  return c.json(await listProjects(c.get("user")));
});

app.get("/v1/projects/:id", requireUser, async (c) => {
  return c.json(await getProject(c.get("user"), c.req.param("id")));
});

app.post("/v1/milestones/:id/fund", requireUser, async (c) => {
  return c.json(await fundMilestone(c.get("user"), c.req.param("id")));
});

app.post("/v1/escrows/:id/pay", requireUser, async (c) => {
  return c.json(await payEscrow(c.get("user"), c.req.param("id")));
});

app.get("/v1/escrows/:id", requireUser, async (c) => {
  return c.json(await syncEscrow(c.req.param("id")));
});

app.post("/v1/escrows/:id/sync", requireUser, async (c) => {
  return c.json(await syncEscrow(c.req.param("id")));
});

app.post("/v1/escrows/:id/deliver", requireUser, async (c) => {
  return c.json(await deliverMilestone(c.get("user"), c.req.param("id")));
});

app.post("/v1/escrows/:id/approve", requireUser, async (c) => {
  return c.json(await approveMilestone(c.get("user"), c.req.param("id")));
});

app.post("/v1/escrows/:id/reject", requireUser, async (c) => {
  return c.json(await rejectMilestone(c.get("user"), c.req.param("id")));
});

app.get("/v1/escrows/:id/events", requireUser, async (c) => {
  const id = c.req.param("id");
  await getEscrow(id); // 404 before opening the stream

  return streamSSE(c, async (stream) => {
    const write = async (type: string, data: unknown) => {
      try {
        await stream.writeSSE({ event: type, data: JSON.stringify(data) });
      } catch {
        // client disconnected
      }
    };

    const unsubscribe = subscribe(id, (event) => {
      void write(event.type, event.data);
    });
    await write("snapshot", await getEscrow(id));

    await new Promise<void>((resolve) => {
      const abort = () => {
        unsubscribe();
        resolve();
      };
      if (c.req.raw.signal.aborted) abort();
      else c.req.raw.signal.addEventListener("abort", abort, { once: true });
    });
  });
});

app.post("/v1/income", requireUser, async (c) => {
  const input = parse(periodSchema, await body(c));
  return c.json(
    await issueCredential(c.get("user"), input.from, input.to),
    201,
  );
});

app.get("/v1/income", requireUser, async (c) => {
  return c.json(await listCredentials(c.get("user")));
});

app.get("/verify/:id", async (c) => {
  const result = await verifyCredential(c.req.param("id"));
  if (!result) return c.json({ error: "credential not found" }, 404);
  return c.json(result);
});

app.post("/v1/claims", requireUser, async (c) => {
  const input = parse(claimSchema, await body(c));
  return c.json(await createClaim(c.get("user"), input.escrowId), 201);
});

app.get("/v1/claims/:token", async (c) => {
  return c.json(await previewClaim(c.req.param("token")));
});

app.post("/v1/claims/:token/redeem", requireUser, async (c) => {
  return c.json(await redeemClaim(c.get("user"), c.req.param("token")));
});

app.notFound((c) => c.json({ error: "not found" }, 404));

app.onError((error, c) => {
  if (error instanceof AuthError) {
    return c.json({ error: error.message }, error.status);
  }
  if (error instanceof EscrowError) {
    return c.json({ error: error.message }, error.status as 400);
  }
  if (error instanceof FxError) {
    return c.json({ error: error.message }, error.status);
  }
  if (error instanceof CorridorError) {
    return c.json({ error: error.message }, error.status);
  }
  if (error instanceof FiberError) {
    return c.json({ error: error.message, detail: error.detail ?? null }, 502);
  }
  console.error("[api]", error);
  return c.json({ error: "internal error" }, 500);
});
