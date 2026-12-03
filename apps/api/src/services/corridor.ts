/**
 * Off-ramp corridors.
 *
 * A corridor describes one payout route: local currency, indicative rate, fee, limits and the
 * payout methods a partner would support. Only the sandbox adapter ships; `PayoutAdapter` is the
 * boundary a licensed partner plugs into. Nothing here moves real money.
 */
import { desc, eq } from "drizzle-orm";
import { db, payouts, type Payout, type User } from "@serio/db";
import { randomHex } from "@serio/shared";

export class CorridorError extends Error {
  constructor(
    message: string,
    public readonly status: 400 | 404 = 400,
  ) {
    super(message);
    this.name = "CorridorError";
  }
}

export type Corridor = {
  code: string;
  country: string;
  currency: string;
  /** Indicative local-currency units per 1 CKB. */
  rate: string;
  feeBps: number;
  minCkb: string;
  maxCkb: string;
  etaMinutes: number;
  methods: string[];
  partner: string;
};

export const CORRIDORS: Corridor[] = [
  {
    code: "PH",
    country: "Philippines",
    currency: "PHP",
    rate: "0.24",
    feeBps: 90,
    minCkb: "100000000",
    maxCkb: "50000000000",
    etaMinutes: 15,
    methods: ["bank", "ewallet"],
    partner: "sandbox",
  },
  {
    code: "VN",
    country: "Vietnam",
    currency: "VND",
    rate: "95",
    feeBps: 110,
    minCkb: "100000000",
    maxCkb: "50000000000",
    etaMinutes: 20,
    methods: ["bank"],
    partner: "sandbox",
  },
  {
    code: "ID",
    country: "Indonesia",
    currency: "IDR",
    rate: "62",
    feeBps: 100,
    minCkb: "100000000",
    maxCkb: "50000000000",
    etaMinutes: 25,
    methods: ["bank", "ewallet"],
    partner: "sandbox",
  },
];

const SCALE = 100_000_000n;

function scaled(rate: string): bigint {
  const [whole, fraction = ""] = rate.split(".");
  return BigInt(whole) * SCALE + BigInt((fraction + "00000000").slice(0, 8));
}

function corridorFor(code: string): Corridor {
  const corridor = CORRIDORS.find((entry) => entry.code === code.toUpperCase());
  if (!corridor) throw new CorridorError("unknown corridor", 404);
  return corridor;
}

export function quotePayout(input: { corridor: string; amountCkb: string }) {
  const corridor = corridorFor(input.corridor);
  if (!/^\d+$/.test(input.amountCkb)) {
    throw new CorridorError("amountCkb must be an integer in shannons");
  }
  const amount = BigInt(input.amountCkb);
  if (amount < BigInt(corridor.minCkb)) {
    throw new CorridorError(`minimum for ${corridor.code} is ${corridor.minCkb} shannons`);
  }
  if (amount > BigInt(corridor.maxCkb)) {
    throw new CorridorError(`maximum for ${corridor.code} is ${corridor.maxCkb} shannons`);
  }

  const fee = (amount * BigInt(corridor.feeBps)) / 10_000n;
  const net = amount - fee;
  const localAmount = (net * scaled(corridor.rate)) / SCALE;

  return {
    corridor: corridor.code,
    country: corridor.country,
    currency: corridor.currency,
    amountCkb: amount.toString(),
    feeCkb: fee.toString(),
    netCkb: net.toString(),
    rate: corridor.rate,
    localAmount: localAmount.toString(),
    feeBps: corridor.feeBps,
    etaMinutes: corridor.etaMinutes,
    methods: corridor.methods,
    partner: corridor.partner,
    indicative: true,
    expiresAt: new Date(Date.now() + 60_000),
  };
}

export type PayoutRequest = {
  corridor: string;
  amountCkb: string;
  accountName: string;
  accountNumber: string;
  method?: string;
};

export type PayoutReceipt = {
  reference: string;
  state: "sandbox_queued" | "paid";
};

/** The partner boundary. A licensed provider implements this; the demo ships a sandbox. */
export interface PayoutAdapter {
  name: string;
  submit(request: PayoutRequest): Promise<PayoutReceipt>;
}

export const sandboxAdapter: PayoutAdapter = {
  name: "sandbox",
  async submit() {
    return { reference: `SBX-${randomHex(6).toUpperCase()}`, state: "sandbox_queued" };
  },
};

function payoutView(row: Payout) {
  return {
    id: row.id,
    corridor: row.corridor,
    amountCkb: row.amountCkb,
    localCurrency: row.localCurrency,
    localAmount: row.localAmount,
    rate: row.rate,
    feeBps: row.feeBps,
    feeCkb: row.feeCkb,
    accountName: row.accountName,
    accountNumber: row.accountNumber,
    state: row.state,
    reference: row.reference,
    createdAt: row.createdAt,
  };
}

export async function createPayout(user: User, input: PayoutRequest) {
  const quote = quotePayout({ corridor: input.corridor, amountCkb: input.amountCkb });
  const method = input.method ?? "bank";
  if (!quote.methods.includes(method)) {
    throw new CorridorError(`${method} is not available in ${quote.corridor}`);
  }
  if (input.accountName.trim().length < 2) throw new CorridorError("account name is required");
  if (input.accountNumber.trim().length < 4) {
    throw new CorridorError("account number is required");
  }

  const receipt = await sandboxAdapter.submit({ ...input, method });
  const [row] = await db
    .insert(payouts)
    .values({
      userId: user.id,
      corridor: quote.corridor,
      amountCkb: quote.amountCkb,
      localCurrency: quote.currency,
      localAmount: quote.localAmount,
      rate: quote.rate,
      feeBps: quote.feeBps,
      feeCkb: quote.feeCkb,
      accountName: input.accountName.trim(),
      accountNumber: input.accountNumber.trim(),
      state: receipt.state,
      reference: receipt.reference,
    })
    .returning();

  return { payout: payoutView(row), quote };
}

export async function listPayouts(user: User) {
  const rows = await db
    .select()
    .from(payouts)
    .where(eq(payouts.userId, user.id))
    .orderBy(desc(payouts.createdAt));
  return rows.map(payoutView);
}
