/**
 * Worker-owned node e2e.
 *
 * Registers a different Fiber node as the worker's own, funds a milestone, and proves the hold
 * invoice was created on that node — not on the bundled worker node. Then it unregisters and
 * proves the next invoice goes back to the bundled node.
 *
 * Requires the three local nodes on :8227 / :8237 / :8247.
 */
import { randomBytes } from "node:crypto";

process.env.SERIO_TEST = "1";
process.env.PGLITE_DIR = `.data/node-${Date.now()}`;
process.env.PREIMAGE_SEAL_KEY = randomBytes(32).toString("hex");
process.env.CREDENTIAL_SIGNING_KEY = randomBytes(32).toString("hex");
process.env.SANDBOX_PAY = "true";
process.env.INDEXER_INTERVAL_MS = "500";

const { serve } = await import("@hono/node-server");
const { migrate } = await import("@serio/db");
const { app } = await import("../src/app");
const { fiber } = await import("../src/fiber");

const PORT = 8797;
const base = `http://127.0.0.1:${PORT}`;
const RELAY = "http://127.0.0.1:8237";
const WORKER = "http://127.0.0.1:8247";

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

async function invoiceStatus(rpc: string, paymentHash: string): Promise<string | null> {
  try {
    const invoice = await fiber.getInvoice(rpc, paymentHash);
    return invoice.status;
  } catch {
    return null;
  }
}

const worker = await call("/v1/dev/session", { body: { handle: "node-maya", role: "worker" } });
const client = await call("/v1/dev/session", { body: { handle: "node-arif", role: "client" } });

// A non-worker cannot register a node.
const refused = await call("/v1/worker/node", {
  method: "POST",
  token: client.json.token,
  body: { rpc: RELAY },
});
ok(refused.status === 403, `client refused (${refused.status})`);
console.log("PASS only a worker can register a node");

// A dead endpoint is rejected instead of stored.
const dead = await call("/v1/worker/node", {
  method: "POST",
  token: worker.json.token,
  body: { rpc: "http://127.0.0.1:9999" },
});
ok(dead.status === 502, `unreachable node rejected (${dead.status})`);
console.log("PASS unreachable node rejected");

const registered = await call("/v1/worker/node", {
  method: "POST",
  token: worker.json.token,
  body: { rpc: RELAY },
});
ok(registered.status === 200, `node registered (${registered.status})`);
ok(typeof registered.json.node?.pubkey === "string", "node identity returned");
console.log(`PASS node registered ${registered.json.node.pubkey.slice(0, 12)}…`);

const project = await call("/v1/projects", {
  token: client.json.token,
  body: {
    title: "Own node · Batch 1",
    workerHandle: "node-maya",
    milestones: [{ title: "Rows", amount: "100000000" }],
  },
});
ok(project.status === 201, "project created");

const funded = await call(`/v1/milestones/${project.json.milestones[0].id}/fund`, {
  method: "POST",
  token: client.json.token,
});
ok(funded.status === 200, `funded (${funded.status})`);
const paymentHash = funded.json.paymentHash as string;
ok(typeof paymentHash === "string", "payment hash returned");

const onRelay = await invoiceStatus(RELAY, paymentHash);
ok(onRelay !== null, "invoice exists on the worker's own node");
const onBundled = await invoiceStatus(WORKER, paymentHash);
ok(onBundled === null, "invoice is not on the bundled worker node");
console.log(`PASS invoice created on the worker's node (status ${onRelay})`);

const cleared = await call("/v1/worker/node", { method: "DELETE", token: worker.json.token });
ok(cleared.status === 200 && cleared.json.rpc === null, "node registration cleared");

const project2 = await call("/v1/projects", {
  token: client.json.token,
  body: {
    title: "Own node · Batch 2",
    workerHandle: "node-maya",
    milestones: [{ title: "Rows", amount: "100000000" }],
  },
});
const funded2 = await call(`/v1/milestones/${project2.json.milestones[0].id}/fund`, {
  method: "POST",
  token: client.json.token,
});
ok(funded2.status === 200, "second milestone funded");
const hash2 = funded2.json.paymentHash as string;
ok((await invoiceStatus(WORKER, hash2)) !== null, "invoice back on the bundled node");
ok((await invoiceStatus(RELAY, hash2)) === null, "nothing left on the previous node");
console.log("PASS unregistering returns invoices to the bundled node");

server.close();
console.log("\nPASS worker-owned node — registration, routing, validation, fallback");
process.exit(0);
