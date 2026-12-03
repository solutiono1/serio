import { randomBytes } from "node:crypto";

process.env.SERIO_TEST = "1";
process.env.PGLITE_DIR = `.data/e2e-${Date.now()}`;
process.env.PREIMAGE_SEAL_KEY = randomBytes(32).toString("hex");
process.env.CREDENTIAL_SIGNING_KEY = randomBytes(32).toString("hex");
process.env.SANDBOX_PAY = "true";
process.env.INDEXER_INTERVAL_MS = "300";

const { serve } = await import("@hono/node-server");
const { migrate } = await import("@serio/db");
const { app } = await import("../src/app");
const { startIndexer } = await import("../src/indexer");
const { verifyPayload } = await import("@serio/shared");

const PORT = 8799;
const base = `http://127.0.0.1:${PORT}`;

await migrate();
const stopIndexer = startIndexer();
const server = serve({ fetch: app.fetch, port: PORT });
await new Promise((resolve) => setTimeout(resolve, 400));

type Json = Record<string, any>;

async function call(
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {},
): Promise<Json> {
  const response = await fetch(base + path, {
    method:
      options.method ?? (options.body !== undefined ? "POST" : "GET"),
    headers: {
      "content-type": "application/json",
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const json = (await response.json()) as Json;
  if (!response.ok) {
    throw new Error(`${path} -> ${response.status} ${JSON.stringify(json)}`);
  }
  return json;
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`assert: ${message}`);
}

async function status(path: string, token?: string): Promise<number> {
  const response = await fetch(base + path, {
    headers: token ? { authorization: `Bearer ${token}` } : undefined,
  });
  return response.status;
}

async function waitFor(
  path: string,
  token: string,
  state: string,
  timeoutMs = 20_000,
): Promise<Json> {
  const deadline = Date.now() + timeoutMs;
  let last: Json = {};
  while (Date.now() < deadline) {
    last = await call(path, { token });
    if (last.state === state) return last;
    if (
      ["released", "refunded", "expired"].includes(last.state) &&
      last.state !== state
    ) {
      throw new Error(`terminal ${last.state}, wanted ${state}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`timeout waiting ${state}; last ${JSON.stringify(last)}`);
}

try {
  const health = await call("/health");
  assert(health.ok, "health");
  console.log("health", JSON.stringify(health.nodes));

  const client = await call("/v1/dev/session", {
    body: { handle: "arif", role: "client" },
  });
  const worker = await call("/v1/dev/session", {
    body: { handle: "maya", role: "worker" },
  });
  console.log("sessions", client.user.handle, worker.user.handle);

  assert(
    (await status("/verify/not-a-uuid")) === 404,
    "malformed credential id -> 404",
  );
  assert(
    (await status("/v1/escrows/not-a-uuid", client.token)) === 404,
    "malformed escrow id -> 404",
  );
  assert(
    (await status("/v1/projects/not-a-uuid", client.token)) === 404,
    "malformed project id -> 404",
  );
  console.log("uuid guards 404");

  const project = await call("/v1/projects", {
    token: client.token,
    body: {
      title: "Logo sprint",
      workerHandle: "maya",
      milestones: [
        { title: "Logo", amount: "1000000000" },
        { title: "Guidelines", amount: "500000000" },
      ],
    },
  });
  const [m1, m2] = project.milestones;
  assert(m1 && m2, "two milestones");
  console.log("project", project.id, "total", project.totalAmount);

  const escrow = await call(`/v1/milestones/${m1.id}/fund`, {
    token: client.token,
    body: {},
  });
  assert(escrow.state === "funded", "funded");
  await call(`/v1/escrows/${escrow.id}/pay`, {
    token: client.token,
    body: {},
  });
  const locked = await waitFor(`/v1/escrows/${escrow.id}`, client.token, "locked");
  assert(locked.amountCkb === 10, "10 CKB locked");
  console.log("locked", locked.state, locked.amountCkb, "CKB");

  await call(`/v1/escrows/${escrow.id}/deliver`, {
    token: worker.token,
    body: {},
  });
  await call(`/v1/escrows/${escrow.id}/approve`, {
    token: client.token,
    body: {},
  });
  const released = await waitFor(
    `/v1/escrows/${escrow.id}`,
    client.token,
    "released",
  );
  assert(released.releasedAt, "releasedAt set");
  console.log("released", released.state, released.amountCkb, "CKB");

  const now = Date.now();
  const credential = await call("/v1/income", {
    token: worker.token,
    body: {
      from: new Date(now - 3_600_000).toISOString(),
      to: new Date(now + 3_600_000).toISOString(),
    },
  });
  assert(credential.count === 1, "one released escrow");
  assert(credential.total === "10.00000000", "credential total");
  const verified = await call(`/verify/${credential.id}`);
  assert(verified.valid === true, "credential verifies");
  const tampered = { ...credential.payload, total: "999.00000000" };
  assert(
    verifyPayload(tampered, credential.signature, credential.publicKey) === false,
    "tampered credential fails",
  );
  console.log("credential", credential.id, credential.total, "verified");

  const escrow2 = await call(`/v1/milestones/${m2.id}/fund`, {
    token: client.token,
    body: {},
  });
  await call(`/v1/escrows/${escrow2.id}/pay`, {
    token: client.token,
    body: {},
  });
  await waitFor(`/v1/escrows/${escrow2.id}`, client.token, "locked");
  await call(`/v1/escrows/${escrow2.id}/reject`, {
    token: client.token,
    body: {},
  });
  const refunded = await waitFor(
    `/v1/escrows/${escrow2.id}`,
    client.token,
    "refunded",
  );
  assert(refunded.refundedAt, "refundedAt set");
  console.log("refunded", refunded.state, refunded.amountCkb, "CKB");

  const openProject = await call("/v1/projects", {
    token: client.token,
    body: {
      title: "Data labels",
      milestones: [{ title: "Batch 1", amount: "200000000" }],
    },
  });
  const m3 = openProject.milestones[0];
  const escrow3 = await call(`/v1/milestones/${m3.id}/fund`, {
    token: client.token,
    body: {},
  });
  await call(`/v1/escrows/${escrow3.id}/pay`, {
    token: client.token,
    body: {},
  });
  await waitFor(`/v1/escrows/${escrow3.id}`, client.token, "locked");

  const claim = await call("/v1/claims", {
    token: client.token,
    body: { escrowId: escrow3.id },
  });
  const preview = await call(`/v1/claims/${claim.token}`);
  assert(preview.amountCkb === 2, "claim amount");
  const sari = await call("/v1/dev/session", {
    body: { handle: "sari", role: "worker" },
  });
  const redeemed = await call(`/v1/claims/${claim.token}/redeem`, {
    token: sari.token,
    body: {},
  });
  assert(redeemed.project.workerId === sari.user.id, "worker assigned by claim");
  console.log("claim redeemed by", sari.user.handle);

  console.log("PASS — escrow, refund, credential, claim");
  server.close();
  stopIndexer();
  process.exit(0);
} catch (error) {
  console.error("FAIL", error);
  server.close();
  stopIndexer();
  process.exit(1);
}
