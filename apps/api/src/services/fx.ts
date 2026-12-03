/**
 * Cross-asset swaps.
 *
 * Both legs are hold invoices that carry the same payment hash. The preimage is generated here,
 * sealed with AES-256-GCM, and revealed only when both legs are funded. Revealing it settles both
 * invoices, so neither party can take one leg without making the other settleable. Settlement is
 * idempotent: a crash between the two settles leaves the swap in `settling`, and retrying finishes
 * it because the same preimage is still held.
 *
 * Rates are operator-supplied indicative rates (`FX_RATES`), not a market feed.
 */
import { desc, eq } from "drizzle-orm";
import { db, fxQuotes, fxSwaps, users, type FxSwap, type User } from "@serio/db";
import {
  assetFor,
  hexToBytes,
  randomHex,
  sha256Hex,
  toHexAmount,
} from "@serio/shared";
import { config } from "../config";
import { fiber } from "../fiber";
import { sealSecret, unsealSecret } from "../seal";
import { workerRpcFor } from "./escrow";
import { isUuid } from "../validate";

export class FxError extends Error {
  constructor(
    message: string,
    public readonly status: 400 | 403 | 404 | 409 = 400,
  ) {
    super(message);
    this.name = "FxError";
  }
}

const QUOTE_TTL_MS = 60_000;
const SCALE = 100_000_000n;

function rateFor(from: string, to: string): bigint {
  const rate = config.fxRates[`${from}-${to}`];
  if (!rate) throw new FxError(`no rate for ${from}/${to}`, 409);
  const [whole, fraction = ""] = rate.split(".");
  const scaled =
    BigInt(whole) * SCALE + BigInt((fraction + "00000000").slice(0, 8));
  if (scaled <= 0n) throw new FxError(`invalid rate for ${from}/${to}`, 409);
  return scaled;
}

export function convert(amount: bigint, from: string, to: string): bigint {
  return (amount * rateFor(from, to)) / SCALE;
}

function view(quote: {
  id: string;
  makerId: string;
  fromAsset: string;
  toAsset: string;
  fromAmount: string;
  toAmount: string;
  rate: string;
  expiresAt: Date;
  createdAt: Date;
}) {
  return {
    id: quote.id,
    makerId: quote.makerId,
    fromAsset: quote.fromAsset,
    toAsset: quote.toAsset,
    fromAmount: quote.fromAmount,
    toAmount: quote.toAmount,
    rate: quote.rate,
    expiresAt: quote.expiresAt,
    createdAt: quote.createdAt,
  };
}

export async function createQuote(
  taker: User,
  input: { makerHandle: string; fromAsset: string; toAsset: string; fromAmount: string },
) {
  const from = assetFor(input.fromAsset);
  const to = assetFor(input.toAsset);
  if (!/^\d+$/.test(input.fromAmount) || BigInt(input.fromAmount) <= 0n) {
    throw new FxError("fromAmount must be a positive integer in base units");
  }

  const [maker] = await db
    .select()
    .from(users)
    .where(eq(users.handle, input.makerHandle.trim().toLowerCase()))
    .limit(1);
  if (!maker) throw new FxError("maker not found", 404);
  if (maker.id === taker.id) throw new FxError("a swap needs two parties");

  const fromAmount = BigInt(input.fromAmount);
  const toAmount = convert(fromAmount, from.symbol, to.symbol);
  if (toAmount <= 0n) throw new FxError("amount is too small for this rate");

  const rate = config.fxRates[`${from.symbol}-${to.symbol}`]!;
  const [quote] = await db
    .insert(fxQuotes)
    .values({
      makerId: maker.id,
      fromAsset: from.symbol,
      toAsset: to.symbol,
      fromAmount: fromAmount.toString(),
      toAmount: toAmount.toString(),
      rate,
      expiresAt: new Date(Date.now() + QUOTE_TTL_MS),
    })
    .returning();

  return view(quote);
}

/** Receiving node for a party. Distinct nodes are required: one node cannot hold two invoices
 * with the same payment hash. The bundled relay is the sandbox fallback for the second party. */
async function receivingRpc(user: User, avoid: string | null): Promise<string> {
  const preferred = await workerRpcFor(user.id);
  if (preferred !== avoid) return preferred;
  const relay = config.relayRpc;
  if (relay !== avoid) return relay;
  return config.clientRpc;
}

/** The node a party pays from. In production this is their own node; the sandbox pays the taker's
 * leg from the demo client wallet, which is the only funded payer besides a worker's own node. */
async function payingRpc(user: User): Promise<string> {
  if (user.nodeRpc) return user.nodeRpc;
  return user.role === "worker" ? config.workerRpc : config.clientRpc;
}

function swapView(swap: FxSwap) {
  return {
    id: swap.id,
    makerId: swap.makerId,
    takerId: swap.takerId,
    fromAsset: swap.fromAsset,
    toAsset: swap.toAsset,
    fromAmount: swap.fromAmount,
    toAmount: swap.toAmount,
    paymentHash: swap.paymentHash,
    makerInvoice: swap.makerInvoice,
    takerInvoice: swap.takerInvoice,
    state: swap.state,
    createdAt: swap.createdAt,
    settledAt: swap.settledAt,
  };
}

export async function createSwap(taker: User, quoteId: string) {
  if (!isUuid(quoteId)) throw new FxError("quote not found", 404);
  const [quote] = await db.select().from(fxQuotes).where(eq(fxQuotes.id, quoteId)).limit(1);
  if (!quote) throw new FxError("quote not found", 404);
  if (quote.expiresAt <= new Date()) throw new FxError("quote expired", 409);

  const [maker] = await db.select().from(users).where(eq(users.id, quote.makerId)).limit(1);
  if (!maker) throw new FxError("maker not found", 404);

  const preimage = randomHex(32);
  const paymentHash = `0x${sha256Hex(hexToBytes(preimage))}`;
  const makerRpc = await receivingRpc(maker, null);
  const takerRpc = await receivingRpc(taker, makerRpc);
  if (makerRpc === takerRpc) throw new FxError("the parties need distinct nodes");

  const makerAsset = assetFor(quote.fromAsset);
  const takerAsset = assetFor(quote.toAsset);
  const expiry = { expirySeconds: 86_400, finalExpiryDeltaMs: 57_600_000 };

  const makerInvoice = await fiber.newInvoice(makerRpc, {
    amount: toHexAmount(quote.fromAmount),
    paymentHash,
    description: `swap ${quote.fromAsset}→${quote.toAsset}`,
    udtTypeScript: makerAsset.udt,
    ...expiry,
  });
  const takerInvoice = await fiber.newInvoice(takerRpc, {
    amount: toHexAmount(quote.toAmount),
    paymentHash,
    description: `swap ${quote.fromAsset}→${quote.toAsset}`,
    udtTypeScript: takerAsset.udt,
    ...expiry,
  });

  const sealed = sealSecret(preimage);
  const [swap] = await db
    .insert(fxSwaps)
    .values({
      quoteId: quote.id,
      makerId: maker.id,
      takerId: taker.id,
      fromAsset: quote.fromAsset,
      toAsset: quote.toAsset,
      fromAmount: quote.fromAmount,
      toAmount: quote.toAmount,
      paymentHash,
      preimageSealed: JSON.stringify(sealed),
      makerInvoice: makerInvoice.invoice_address,
      takerInvoice: takerInvoice.invoice_address,
    })
    .returning();

  return swapView(swap);
}

async function load(swapId: string) {
  if (!isUuid(swapId)) throw new FxError("swap not found", 404);
  const [swap] = await db.select().from(fxSwaps).where(eq(fxSwaps.id, swapId)).limit(1);
  if (!swap) throw new FxError("swap not found", 404);
  return swap;
}

async function invoiceStatus(rpc: string, paymentHash: string) {
  try {
    const invoice = await fiber.getInvoice(rpc, paymentHash);
    return invoice.status;
  } catch {
    return "Missing" as const;
  }
}

export async function fundSwap(user: User, swapId: string) {
  const swap = await load(swapId);
  if (swap.makerId !== user.id && swap.takerId !== user.id) {
    throw new FxError("forbidden", 403);
  }
  if (swap.state !== "open") throw new FxError(`cannot fund in state ${swap.state}`, 409);

  const isMaker = swap.makerId === user.id;
  const [counterparty] = await db
    .select()
    .from(users)
    .where(eq(users.id, isMaker ? swap.takerId : swap.makerId))
    .limit(1);

  const payer = await payingRpc(user);
  const invoice = isMaker ? swap.takerInvoice : swap.makerInvoice;
  const amount = BigInt(isMaker ? swap.toAmount : swap.fromAmount);
  const maxFee = (amount / 50n + 10_000_000n).toString();

  const payment = await fiber.sendPayment(payer, {
    invoice,
    maxFeeAmount: toHexAmount(maxFee),
  });

  return {
    swap: swapView(swap),
    payment,
    counterparty: counterparty?.handle ?? null,
  };
}

export async function settleSwap(user: User, swapId: string) {
  const swap = await load(swapId);
  if (swap.makerId !== user.id && swap.takerId !== user.id) {
    throw new FxError("forbidden", 403);
  }
  if (swap.state === "settled") return swapView(swap);
  if (swap.state === "cancelled") throw new FxError("swap was cancelled", 409);

  const [[maker], [taker]] = await Promise.all([
    db.select().from(users).where(eq(users.id, swap.makerId)).limit(1),
    db.select().from(users).where(eq(users.id, swap.takerId)).limit(1),
  ]);
  if (!maker || !taker) throw new FxError("swap party missing", 409);
  const makerRpc = await receivingRpc(maker, null);
  const takerRpc = await receivingRpc(taker, makerRpc);

  const [makerStatus, takerStatus] = await Promise.all([
    invoiceStatus(makerRpc, swap.paymentHash),
    invoiceStatus(takerRpc, swap.paymentHash),
  ]);
  if (makerStatus !== "Received" || takerStatus !== "Received") {
    throw new FxError(
      `both legs must be funded before settling (maker ${makerStatus}, taker ${takerStatus})`,
      409,
    );
  }

  const sealed = JSON.parse(swap.preimageSealed) as { ct: string; iv: string; tag: string };
  const preimage = unsealSecret(sealed);
  await db.update(fxSwaps).set({ state: "settling" }).where(eq(fxSwaps.id, swap.id));

  const results: Array<{ leg: string; ok: boolean; error?: string }> = [];
  for (const [leg, rpc] of [
    ["maker", makerRpc],
    ["taker", takerRpc],
  ] as const) {
    try {
      await fiber.settleInvoice(rpc, swap.paymentHash, preimage);
      results.push({ leg, ok: true });
    } catch (error) {
      results.push({ leg, ok: false, error: error instanceof Error ? error.message : "failed" });
    }
  }

  if (results.some((result) => !result.ok)) {
    // Leave the swap in `settling`: the preimage is still sealed and a retry finishes the job.
    throw new FxError(
      `settlement incomplete: ${results
        .filter((result) => !result.ok)
        .map((result) => `${result.leg}: ${result.error}`)
        .join("; ")}`,
      409,
    );
  }

  const [settled] = await db
    .update(fxSwaps)
    .set({ state: "settled", settledAt: new Date() })
    .where(eq(fxSwaps.id, swap.id))
    .returning();
  return swapView(settled);
}

export async function getSwap(user: User, swapId: string) {
  const swap = await load(swapId);
  if (swap.makerId !== user.id && swap.takerId !== user.id) {
    throw new FxError("forbidden", 403);
  }
  return swapView(swap);
}

export async function listSwaps(user: User) {
  const rows = await db
    .select()
    .from(fxSwaps)
    .where(eq(fxSwaps.makerId, user.id))
    .orderBy(desc(fxSwaps.createdAt));
  const asTaker = await db
    .select()
    .from(fxSwaps)
    .where(eq(fxSwaps.takerId, user.id))
    .orderBy(desc(fxSwaps.createdAt));
  return [...rows, ...asTaker].map(swapView);
}
