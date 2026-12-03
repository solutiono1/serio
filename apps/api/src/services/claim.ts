import { and, eq, isNull } from "drizzle-orm";
import {
  claims,
  db,
  escrows,
  events,
  milestones,
  projects,
  type User,
} from "@serio/db";
import { randomToken, sha256Hex } from "@serio/shared";
import { config } from "../config";
import { EscrowError } from "./escrow";
import { isUuid } from "../validate";

async function loadClaim(token: string) {
  const tokenHash = sha256Hex(token);
  const rows = await db
    .select({
      claim: claims,
      escrow: escrows,
      milestone: milestones,
      project: projects,
    })
    .from(claims)
    .innerJoin(escrows, eq(claims.escrowId, escrows.id))
    .innerJoin(milestones, eq(escrows.milestoneId, milestones.id))
    .innerJoin(projects, eq(milestones.projectId, projects.id))
    .where(eq(claims.tokenHash, tokenHash))
    .limit(1);
  if (!rows[0]) throw new EscrowError("claim not found", 404);
  return rows[0];
}

export async function createClaim(user: User, escrowId: string) {
  if (!isUuid(escrowId)) throw new EscrowError("escrow not found", 404);
  const rows = await db
    .select({ escrow: escrows, milestone: milestones, project: projects })
    .from(escrows)
    .innerJoin(milestones, eq(escrows.milestoneId, milestones.id))
    .innerJoin(projects, eq(milestones.projectId, projects.id))
    .where(eq(escrows.id, escrowId))
    .limit(1);
  if (!rows[0]) throw new EscrowError("escrow not found", 404);
  const { escrow, project } = rows[0];
  if (project.clientId !== user.id) throw new EscrowError("forbidden", 403);
  if (project.workerId) {
    throw new EscrowError("worker already assigned", 409);
  }

  const token = randomToken();
  const expiresAt = new Date(
    Date.now() + config.claimTtlHours * 60 * 60 * 1000,
  );
  await db.insert(claims).values({
    tokenHash: sha256Hex(token),
    escrowId,
    expiresAt,
  });
  await db.insert(events).values({
    entity: "escrow",
    entityId: escrowId,
    action: "claim.created",
    payload: { expiresAt: expiresAt.toISOString() },
  });

  return {
    token,
    expiresAt,
    escrowId,
    amount: escrow.amount,
    amountCkb: Number(BigInt(escrow.amount)) / 1e8,
    projectTitle: project.title,
  };
}

export async function previewClaim(token: string) {
  const { claim, escrow, project } = await loadClaim(token);
  return {
    escrowId: escrow.id,
    state: escrow.state,
    amount: escrow.amount,
    amountCkb: Number(BigInt(escrow.amount)) / 1e8,
    currency: project.currency,
    projectTitle: project.title,
    expiresAt: claim.expiresAt,
    redeemedAt: claim.redeemedAt,
  };
}

export async function redeemClaim(user: User, token: string) {
  const { claim, escrow, project } = await loadClaim(token);
  if (claim.redeemedAt) throw new EscrowError("claim already redeemed", 409);
  if (claim.expiresAt.getTime() < Date.now()) {
    throw new EscrowError("claim expired", 410);
  }

  const [updated] = await db
    .update(projects)
    .set({ workerId: user.id })
    .where(and(eq(projects.id, project.id), isNull(projects.workerId)))
    .returning();
  if (!updated) throw new EscrowError("worker already assigned", 409);

  await db
    .update(claims)
    .set({ redeemedBy: user.id, redeemedAt: new Date() })
    .where(eq(claims.id, claim.id));
  await db.insert(events).values({
    entity: "escrow",
    entityId: escrow.id,
    action: "claim.redeemed",
    payload: { userId: user.id },
  });

  return {
    project: updated,
    escrowId: escrow.id,
    amount: escrow.amount,
    amountCkb: Number(BigInt(escrow.amount)) / 1e8,
  };
}
