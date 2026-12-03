import { and, desc, eq, gte, inArray, lte, or } from "drizzle-orm";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import {
  db,
  escrows,
  events,
  milestones,
  payments,
  projects,
  users,
  type Escrow,
  type Milestone,
  type Project,
  type User,
} from "@serio/db";
import {
  assetFor,
  hexToBytes,
  randomHex,
  sha256Hex,
  shannonsToCkb,
  toHexAmount,
} from "@serio/shared";
import { config } from "../config";
import { fiber } from "../fiber";
import { publish } from "../sse";
import { isUuid } from "../validate";

export class EscrowError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
  ) {
    super(message);
    this.name = "EscrowError";
  }
}

type Context = { escrow: Escrow; milestone: Milestone; project: Project };

const SANDBOX_ITEM_EXPIRY_SECONDS = 86_400;
const SANDBOX_FINAL_EXPIRY_MS = 57_600_000; // 16h minimum on v0.10.1

function sealPreimage(preimage: string) {
  const key = Buffer.from(config.preimageSealKey, "hex");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(preimage, "utf8"),
    cipher.final(),
  ]);
  return {
    preimageCt: ciphertext.toString("hex"),
    preimageIv: iv.toString("hex"),
    preimageTag: cipher.getAuthTag().toString("hex"),
  };
}

function unsealPreimage(escrow: Escrow): string {
  const key = Buffer.from(config.preimageSealKey, "hex");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(escrow.preimageIv, "hex"),
  );
  decipher.setAuthTag(Buffer.from(escrow.preimageTag, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(escrow.preimageCt, "hex")),
    decipher.final(),
  ]).toString("utf8");
}

async function context(escrowId: string): Promise<Context> {
  if (!isUuid(escrowId)) throw new EscrowError("escrow not found", 404);
  const rows = await db
    .select({ escrow: escrows, milestone: milestones, project: projects })
    .from(escrows)
    .innerJoin(milestones, eq(escrows.milestoneId, milestones.id))
    .innerJoin(projects, eq(milestones.projectId, projects.id))
    .where(eq(escrows.id, escrowId))
    .limit(1);
  if (!rows[0]) throw new EscrowError("escrow not found", 404);
  return rows[0];
}

async function logEvent(
  entity: string,
  entityId: string,
  action: string,
  payload: Record<string, unknown> = {},
) {
  await db.insert(events).values({ entity, entityId, action, payload });
}

export function escrowView(ctx: Context) {
  const { escrow, milestone, project } = ctx;
  return {
    id: escrow.id,
    state: escrow.state,
    amount: escrow.amount,
    amountCkb: shannonsToCkb(escrow.amount),
    currency: project.currency,
    paymentHash: escrow.paymentHash,
    invoice: escrow.invoice,
    paymentHashOnChain: escrow.payoutPaymentHash,
    createdAt: escrow.createdAt,
    fundedAt: escrow.fundedAt,
    releasedAt: escrow.releasedAt,
    refundedAt: escrow.refundedAt,
    milestone: {
      id: milestone.id,
      idx: milestone.idx,
      title: milestone.title,
      state: milestone.state,
    },
    project: {
      id: project.id,
      title: project.title,
      clientId: project.clientId,
      workerId: project.workerId,
    },
  };
}

export async function createProject(
  client: User,
  input: {
    title: string;
    workerHandle?: string;
    currency?: string;
    milestones: Array<{ title: string; amount: string }>;
  },
) {
  let workerId: string | null = null;
  if (input.workerHandle) {
    const [worker] = await db
      .insert(users)
      .values({ handle: input.workerHandle, role: "worker" })
      .onConflictDoUpdate({
        target: users.handle,
        set: { role: "worker" },
      })
      .returning();
    workerId = worker.id;
  }

  const total = input.milestones.reduce(
    (sum, milestone) => sum + BigInt(milestone.amount),
    0n,
  );

  const [project] = await db
    .insert(projects)
    .values({
      clientId: client.id,
      workerId,
      title: input.title,
      currency: input.currency ?? "CKB",
      totalAmount: total.toString(),
    })
    .returning();

  const created = await db
    .insert(milestones)
    .values(
      input.milestones.map((milestone, idx) => ({
        projectId: project.id,
        idx,
        title: milestone.title,
        amount: milestone.amount,
      })),
    )
    .returning();

  await logEvent("project", project.id, "project.created", {
    title: input.title,
    milestones: created.length,
  });

  return { ...project, milestones: created };
}

export async function getProject(user: User, projectId: string) {
  if (!isUuid(projectId)) throw new EscrowError("project not found", 404);
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);
  if (!project) throw new EscrowError("project not found", 404);
  if (project.clientId !== user.id && project.workerId !== user.id) {
    throw new EscrowError("forbidden", 403);
  }
  const ms = await db
    .select()
    .from(milestones)
    .where(eq(milestones.projectId, projectId))
    .orderBy(milestones.idx);
  const escrowRows = await db
    .select({ escrow: escrows, milestone: milestones })
    .from(escrows)
    .innerJoin(milestones, eq(escrows.milestoneId, milestones.id))
    .where(eq(milestones.projectId, projectId));
  const byMilestone = new Map(
    escrowRows.map((row) => [row.milestone.id, row.escrow]),
  );
  return {
    ...project,
    milestones: ms.map((milestone) => ({
      ...milestone,
      escrow: byMilestone.get(milestone.id) ?? null,
    })),
  };
}

export async function listProjects(user: User) {
  const rows = await db
    .select()
    .from(projects)
    .where(or(eq(projects.clientId, user.id), eq(projects.workerId, user.id)))
    .orderBy(desc(projects.createdAt));
  const result = [];
  for (const project of rows) {
    const ms = await db
      .select()
      .from(milestones)
      .where(eq(milestones.projectId, project.id))
      .orderBy(milestones.idx);
    result.push({ ...project, milestones: ms });
  }
  return result;
}

/**
 * The node that holds the worker's invoice. A worker who registered their own node gets invoices
 * there; otherwise the bundled worker node is used. This is the worker-owned-node path: Serio never
 * needs the worker's key, only their RPC.
 */
export async function workerRpcFor(workerId: string | null): Promise<string> {
  if (!workerId) return config.workerRpc;
  const [row] = await db
    .select({ nodeRpc: users.nodeRpc })
    .from(users)
    .where(eq(users.id, workerId))
    .limit(1);
  return row?.nodeRpc ?? config.workerRpc;
}

export async function fundMilestone(user: User, milestoneId: string) {
  if (!isUuid(milestoneId)) throw new EscrowError("milestone not found", 404);
  const rows = await db
    .select({ milestone: milestones, project: projects })
    .from(milestones)
    .innerJoin(projects, eq(milestones.projectId, projects.id))
    .where(eq(milestones.id, milestoneId))
    .limit(1);
  if (!rows[0]) throw new EscrowError("milestone not found", 404);
  const { milestone, project } = rows[0];
  if (project.clientId !== user.id) throw new EscrowError("forbidden", 403);

  const existing = await db
    .select()
    .from(escrows)
    .where(eq(escrows.milestoneId, milestoneId))
    .limit(1);
  if (existing[0]) return escrowView(await context(existing[0].id));

  const preimage = randomHex(32);
  const paymentHash = `0x${sha256Hex(hexToBytes(preimage))}`;
  const workerRpc = await workerRpcFor(project.workerId);
  const asset = assetFor(project.currency);
  const invoice = await fiber.newInvoice(workerRpc, {
    amount: toHexAmount(milestone.amount),
    paymentHash,
    description: project.title,
    expirySeconds: SANDBOX_ITEM_EXPIRY_SECONDS,
    finalExpiryDeltaMs: SANDBOX_FINAL_EXPIRY_MS,
    udtTypeScript: asset.udt,
  });
  const sealed = sealPreimage(preimage);

  const [escrow] = await db
    .insert(escrows)
    .values({
      milestoneId,
      paymentHash,
      invoice: invoice.invoice_address,
      amount: milestone.amount,
      state: "funded",
      ...sealed,
      expiresAt: new Date(Date.now() + SANDBOX_ITEM_EXPIRY_SECONDS * 1000),
    })
    .returning();

  await db
    .update(milestones)
    .set({ state: "funded" })
    .where(eq(milestones.id, milestoneId));
  await logEvent("escrow", escrow.id, "escrow.funded", {
    paymentHash,
    amount: milestone.amount,
  });
  publish(escrow.id, "state", { state: "funded" });
  return escrowView(await context(escrow.id));
}

export async function payEscrow(user: User, escrowId: string) {
  const ctx = await context(escrowId);
  if (ctx.project.clientId !== user.id) throw new EscrowError("forbidden", 403);
  if (!config.sandboxPay) {
    throw new EscrowError("sandbox payments disabled", 403);
  }
  if (ctx.escrow.state !== "funded") {
    throw new EscrowError(`cannot pay in state ${ctx.escrow.state}`, 409);
  }

  const amount = BigInt(ctx.escrow.amount);
  const maxFee = (amount / 50n + 10_000_000n).toString();
  const payment = await fiber.sendPayment(config.clientRpc, {
    invoice: ctx.escrow.invoice,
    maxFeeAmount: toHexAmount(maxFee),
  });

  await db.insert(payments).values({
    escrowId,
    fiberPaymentHash: payment.payment_hash,
    direction: "client_to_worker",
    amount: ctx.escrow.amount,
    fee: payment.fee,
    status: payment.status,
  });
  await db
    .update(escrows)
    .set({ state: "paying", payoutPaymentHash: payment.payment_hash })
    .where(eq(escrows.id, escrowId));
  await logEvent("escrow", escrowId, "escrow.paying", {
    paymentHash: payment.payment_hash,
  });
  publish(escrowId, "state", { state: "paying" });
  return { payment, escrow: escrowView(await context(escrowId)) };
}

export async function deliverMilestone(user: User, escrowId: string) {
  const ctx = await context(escrowId);
  if (ctx.project.workerId !== user.id) throw new EscrowError("forbidden", 403);
  if (ctx.escrow.state !== "locked") {
    throw new EscrowError(`cannot deliver in state ${ctx.escrow.state}`, 409);
  }
  await db
    .update(escrows)
    .set({ state: "delivered" })
    .where(eq(escrows.id, escrowId));
  await db
    .update(milestones)
    .set({ state: "delivered" })
    .where(eq(milestones.id, ctx.milestone.id));
  await logEvent("escrow", escrowId, "escrow.delivered");
  publish(escrowId, "state", { state: "delivered" });
  return escrowView(await context(escrowId));
}

export async function approveMilestone(user: User, escrowId: string) {
  const ctx = await context(escrowId);
  if (ctx.project.clientId !== user.id) throw new EscrowError("forbidden", 403);
  if (!["locked", "delivered"].includes(ctx.escrow.state)) {
    throw new EscrowError(`cannot approve in state ${ctx.escrow.state}`, 409);
  }
  const preimage = unsealPreimage(ctx.escrow);
  await fiber.settleInvoice(
    await workerRpcFor(ctx.project.workerId),
    ctx.escrow.paymentHash,
    `0x${preimage}`,
  );
  await db
    .update(escrows)
    .set({ state: "releasing" })
    .where(eq(escrows.id, escrowId));
  await logEvent("escrow", escrowId, "escrow.releasing");
  publish(escrowId, "state", { state: "releasing" });
  return syncEscrow(escrowId);
}

export async function rejectMilestone(user: User, escrowId: string) {
  const ctx = await context(escrowId);
  if (ctx.project.clientId !== user.id) throw new EscrowError("forbidden", 403);
  if (!["funded", "locked", "delivered"].includes(ctx.escrow.state)) {
    throw new EscrowError(`cannot reject in state ${ctx.escrow.state}`, 409);
  }
  await fiber.cancelInvoice(await workerRpcFor(ctx.project.workerId), ctx.escrow.paymentHash);
  await db
    .update(escrows)
    .set({ state: "refunding" })
    .where(eq(escrows.id, escrowId));
  await logEvent("escrow", escrowId, "escrow.refunding");
  publish(escrowId, "state", { state: "refunding" });
  return syncEscrow(escrowId);
}

const TERMINAL = new Set(["released", "refunded", "expired"]);

export async function syncEscrow(escrowId: string) {
  const ctx = await context(escrowId);
  if (TERMINAL.has(ctx.escrow.state)) return escrowView(ctx);

  try {
    const invoice = await fiber.getInvoice(
      await workerRpcFor(ctx.project.workerId),
      ctx.escrow.paymentHash,
    );
    let next = ctx.escrow.state;
    if (invoice.status === "Received" && ["funded", "paying"].includes(next)) {
      next = "locked";
    } else if (invoice.status === "Paid" && next !== "released") {
      next = "released";
    } else if (invoice.status === "Cancelled") {
      next = "refunded";
    } else if (invoice.status === "Expired") {
      next = "expired";
    }

    if (next !== ctx.escrow.state) {
      const patch: Partial<typeof escrows.$inferInsert> = { state: next };
      if (next === "locked") patch.fundedAt = new Date();
      if (next === "released") patch.releasedAt = new Date();
      if (next === "refunded") patch.refundedAt = new Date();
      await db.update(escrows).set(patch).where(eq(escrows.id, escrowId));
      if (["locked", "released", "refunded", "expired"].includes(next)) {
        await db
          .update(milestones)
          .set({ state: next })
          .where(eq(milestones.id, ctx.milestone.id));
      }
      await logEvent("escrow", escrowId, `escrow.${next}`, {
        invoiceStatus: invoice.status,
      });
      publish(escrowId, "state", { state: next });
    }

    if (ctx.escrow.payoutPaymentHash) {
      try {
        const payment = await fiber.getPayment(
          config.clientRpc,
          ctx.escrow.payoutPaymentHash,
        );
        await db
          .update(payments)
          .set({
            status: payment.status,
            fee: payment.fee,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(payments.escrowId, escrowId),
              eq(payments.direction, "client_to_worker"),
            ),
          );
      } catch {
        // payer node is optional for state reconciliation
      }
    }
  } catch {
    // node unavailable: keep the last known state; the indexer retries
  }

  return escrowView(await context(escrowId));
}

export async function syncActiveEscrows() {
  const rows = await db
    .select({ id: escrows.id })
    .from(escrows)
    .where(
      inArray(escrows.state, [
        "funded",
        "paying",
        "locked",
        "delivered",
        "releasing",
        "refunding",
      ]),
    );
  for (const row of rows) {
    try {
      await syncEscrow(row.id);
    } catch {
      // continue with the rest
    }
  }
}

export async function getEscrow(escrowId: string) {
  return escrowView(await context(escrowId));
}

export async function listReleasedForPeriod(
  workerId: string,
  from: Date,
  to: Date,
) {
  return db
    .select({ escrow: escrows })
    .from(escrows)
    .innerJoin(milestones, eq(escrows.milestoneId, milestones.id))
    .innerJoin(projects, eq(milestones.projectId, projects.id))
    .where(
      and(
        eq(projects.workerId, workerId),
        eq(escrows.state, "released"),
        gte(escrows.releasedAt, from),
        lte(escrows.releasedAt, to),
      ),
    );
}
