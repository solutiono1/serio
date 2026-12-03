/**
 * Off-ramp corridors e2e. Quotes are indicative; the payout adapter is a sandbox, and the test
 * asserts exactly that rather than pretending a partner is connected.
 */
import { randomBytes } from "node:crypto";

process.env.SERIO_TEST = "1";
process.env.PGLITE_DIR = `.data/corridor-${Date.now()}`;
process.env.PREIMAGE_SEAL_KEY = randomBytes(32).toString("hex");
process.env.CREDENTIAL_SIGNING_KEY = randomBytes(32).toString("hex");
process.env.SANDBOX_PAY = "true";

const { serve } = await import("@hono/node-server");
const { migrate } = await import("@serio/db");
const { app } = await import("../src/app");

const PORT = 8794;
const base = `http://127.0.0.1:${PORT}`;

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

const corridors = await call("/v1/corridors");
ok(corridors.status === 200 && corridors.json.length === 3, "three corridors");
ok(corridors.json.every((c: Json) => c.partner === "sandbox"), "all adapters are sandbox");
console.log("PASS corridor registry");

const quote = await call("/v1/payouts/quote", {
  body: { corridor: "PH", amountCkb: "1000000000" },
});
ok(quote.status === 200, `quote (${quote.status} ${JSON.stringify(quote.json)})`);
ok(quote.json.feeCkb === "9000000", "90 bps fee");
ok(quote.json.netCkb === "991000000", "net after fee");
ok(quote.json.localAmount === "237840000", "local amount at the indicative rate");
ok(quote.json.indicative === true, "quote is labelled indicative");
console.log("PASS payout quote");

const session = await call("/v1/dev/session", { body: { handle: "corridor-maya", role: "worker" } });
const payout = await call("/v1/payouts", {
  token: session.json.token,
  body: {
    corridor: "PH",
    amountCkb: "1000000000",
    accountName: "Maya Santos",
    accountNumber: "001234567890",
    method: "ewallet",
  },
});
ok(payout.status === 201, `payout created (${payout.status} ${JSON.stringify(payout.json)})`);
ok(payout.json.payout.state === "sandbox_queued", "sandbox state");
ok(/^SBX-[0-9A-F]{12}$/.test(payout.json.payout.reference), "sandbox reference");
console.log("PASS sandbox payout");

const listed = await call("/v1/payouts", { token: session.json.token });
ok(listed.status === 200 && listed.json.length === 1, "payout listed for its owner");
ok(listed.json[0].localCurrency === "PHP", "local currency recorded");

const other = await call("/v1/dev/session", { body: { handle: "corridor-arif", role: "client" } });
const others = await call("/v1/payouts", { token: other.json.token });
ok(others.json.length === 0, "payouts are scoped to their owner");
console.log("PASS payout listing is scoped");

const unknown = await call("/v1/payouts/quote", { body: { corridor: "XX", amountCkb: "1000000000" } });
ok(unknown.status === 404, `unknown corridor (${unknown.status})`);

const small = await call("/v1/payouts/quote", { body: { corridor: "PH", amountCkb: "1" } });
ok(small.status === 400, `below minimum (${small.status})`);

const badMethod = await call("/v1/payouts", {
  token: session.json.token,
  body: {
    corridor: "VN",
    amountCkb: "1000000000",
    accountName: "Maya Santos",
    accountNumber: "001234567890",
    method: "ewallet",
  },
});
ok(badMethod.status === 400, `method not offered (${badMethod.status})`);
console.log("PASS corridor validation");

server.close();
console.log("\nPASS corridors — registry, quote, sandbox payout, scoping, validation");
process.exit(0);
