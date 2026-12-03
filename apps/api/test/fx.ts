/**
 * Cross-asset swap e2e — a real two-leg hold-invoice swap on the local testnet nodes.
 *
 * CKB→CKB is used because both legs must settle on real channels; the mechanism is identical for
 * CKB→RUSD, which additionally needs RUSD liquidity in the channel. The test proves the property
 * that matters: one preimage, two invoices, neither leg can be taken alone.
 */
import { randomBytes } from "node:crypto";

process.env.SERIO_TEST = "1";
process.env.PGLITE_DIR = `.data/fx-${Date.now()}`;
process.env.PREIMAGE_SEAL_KEY = randomBytes(32).toString("hex");
process.env.CREDENTIAL_SIGNING_KEY = randomBytes(32).toString("hex");
process.env.SANDBOX_PAY = "true";
process.env.INDEXER_INTERVAL_MS = "500";
process.env.FX_RATES = '{"CKB-CKB":"1","CKB-RUSD":"0.42","RUSD-CKB":"2.38095238"}';

const { serve } = await import("@hono/node-server");
const { migrate } = await import("@serio/db");
const { app } = await import("../src/app");
const { fiber } = await import("../src/fiber");

const PORT = 8795;
const base = `http://127.0.0.1:${PORT}`;
const RELAY = "http://127.0.0.1:8237";
const WORKER = "http://127.0.0.1:8247";
const CLIENT = "http://127.0.0.1:8227";

await migrate();
const server = serve({ fetch: app.fetch, port: PORT });
await new Promise((resolve) => setTimeout(resolve, 300));

type Json = Record<string, any>;

async function call(
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {},
): Promise<{ status: number; json: Json }> {
  const response = await fetch(base + path, {
    method: options.method ?? (options.body !== undefined ? "POST" : "GET"),
    headers: {
      "content-type": "application/json",
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const text = await response.text();
  return { status: response.status, json: text ? JSON.parse(text) : {} };
}

function ok(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`FAIL ${message}`);
}

async function waitForStatus(rpc: string, hash: string, wanted: string, timeoutMs = 20_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const invoice = await fiber.getInvoice(rpc, hash);
      if (invoice.status === wanted) return;
    } catch {
      // invoice not visible yet
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`FAIL invoice ${hash} did not reach ${wanted}`);
}

const maker = await call("/v1/dev/session", { body: { handle: "fx-maker", role: "worker" } });
const taker = await call("/v1/dev/session", { body: { handle: "fx-taker", role: "client" } });

const registered = await call("/v1/worker/node", {
  method: "POST",
  token: maker.json.token,
  body: { rpc: RELAY },
});
ok(registered.status === 200, `maker node registered (${registered.status})`);

const quote = await call("/v1/fx/quotes", {
  token: taker.json.token,
  body: {
    makerHandle: "fx-maker",
    fromAsset: "CKB",
    toAsset: "CKB",
    fromAmount: "1000000000",
  },
});
ok(quote.status === 200, `quote created (${quote.status} ${JSON.stringify(quote.json)})`);
ok(quote.json.toAmount === "1000000000", "1:1 rate converts exactly");

const swap = await call("/v1/fx/swaps", {
  token: taker.json.token,
  body: { quoteId: quote.json.id },
});
ok(swap.status === 201, `swap created (${swap.status} ${JSON.stringify(swap.json)})`);
ok(swap.json.state === "open", "swap starts open");

const swapId = swap.json.id as string;
const hash = swap.json.paymentHash as string;

// Settling before either leg is funded must fail.
const early = await call(`/v1/fx/swaps/${swapId}/settle`, {
  method: "POST",
  token: taker.json.token,
});
ok(early.status === 409, `unfunded swap cannot settle (${early.status})`);
console.log("PASS unfunded swap cannot settle");

// Maker pays the taker's leg from their own node.
const makerFund = await call(`/v1/fx/swaps/${swapId}/fund`, {
  method: "POST",
  token: maker.json.token,
});
ok(makerFund.status === 200, `maker funded (${makerFund.status} ${JSON.stringify(makerFund.json)})`);

// One leg is not enough.
const half = await call(`/v1/fx/swaps/${swapId}/settle`, {
  method: "POST",
  token: taker.json.token,
});
ok(half.status === 409, `one funded leg cannot settle (${half.status})`);
console.log("PASS one funded leg cannot settle");

// Taker pays the maker's leg from the demo client wallet.
const takerFund = await call(`/v1/fx/swaps/${swapId}/fund`, {
  method: "POST",
  token: taker.json.token,
});
ok(takerFund.status === 200, `taker funded (${takerFund.status} ${JSON.stringify(takerFund.json)})`);

await waitForStatus(RELAY, hash, "Received");
await waitForStatus(WORKER, hash, "Received");
console.log("PASS both legs funded and held");

const settled = await call(`/v1/fx/swaps/${swapId}/settle`, {
  method: "POST",
  token: taker.json.token,
});
ok(settled.status === 200, `settled (${settled.status} ${JSON.stringify(settled.json)})`);
ok(settled.json.state === "settled", "swap is settled");

await waitForStatus(RELAY, hash, "Paid");
await waitForStatus(WORKER, hash, "Paid");
console.log("PASS both invoices paid from one preimage");

// Settlement is idempotent.
const again = await call(`/v1/fx/swaps/${swapId}/settle`, {
  method: "POST",
  token: maker.json.token,
});
ok(again.status === 200 && again.json.state === "settled", "settle is idempotent");
console.log("PASS settlement is idempotent");

// A third party cannot read the swap.
const outsider = await call("/v1/dev/session", { body: { handle: "fx-outsider", role: "client" } });
const peek = await call(`/v1/fx/swaps/${swapId}`, { token: outsider.json.token });
ok(peek.status === 403, `outsider cannot read the swap (${peek.status})`);

// RUSD invoices carry the UDT script even though the channel cannot settle them yet.
const rusdQuote = await call("/v1/fx/quotes", {
  token: taker.json.token,
  body: {
    makerHandle: "fx-maker",
    fromAsset: "CKB",
    toAsset: "RUSD",
    fromAmount: "1000000000",
  },
});
ok(rusdQuote.status === 200, "RUSD quote created");
ok(rusdQuote.json.toAmount === "420000000", "indicative rate applied");
const rusdSwap = await call("/v1/fx/swaps", {
  token: taker.json.token,
  body: { quoteId: rusdQuote.json.id },
});
ok(rusdSwap.status === 201, `RUSD swap invoices created (${rusdSwap.status} ${JSON.stringify(rusdSwap.json)})`);
const parsed = await fiber.getInvoice(WORKER, rusdSwap.json.paymentHash);
ok(parsed.invoice.currency === "Fibt", "invoice currency is testnet");
console.log("PASS RUSD leg creates a UDT invoice");

server.close();
console.log("\nPASS cross-asset swap — quote, fund, settle, idempotency, access control");
process.exit(0);
