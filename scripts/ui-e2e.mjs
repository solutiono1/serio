import { firefox } from "playwright-core";

const API = process.env.SERIO_API ?? "http://127.0.0.1:8787";
const WEB = process.env.SERIO_WEB ?? "http://127.0.0.1:3000";
const stamp = Date.now().toString().slice(-6);

async function call(path, { method = "GET", token, body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`${path} ${res.status} ${JSON.stringify(json)}`);
  return json;
}
const assert = (c, m) => { if (!c) throw new Error("assert: " + m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitState(token, id, want, timeout = 25000) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    last = await call(`/v1/escrows/${id}`, { token });
    if (last.state === want) return last;
    await sleep(300);
  }
  throw new Error(`timeout ${want}, last ${last?.state}`);
}

const clientHandle = `arif-ui-${stamp}`;
const workerHandle = `maya-ui-${stamp}`;
const sariHandle = `sari-ui-${stamp}`;

const client = await call("/v1/dev/session", { method: "POST", body: { handle: clientHandle, role: "client" } });
const worker = await call("/v1/dev/session", { method: "POST", body: { handle: workerHandle, role: "worker" } });
const sari = await call("/v1/dev/session", { method: "POST", body: { handle: sariHandle, role: "worker" } });

// P1: full release for the verify page
const p1 = await call("/v1/projects", {
  method: "POST", token: client.token,
  body: { title: `Logo sprint ${stamp}`, workerHandle, milestones: [
    { title: "Logo", amount: "1000000000" },
    { title: "Guidelines", amount: "500000000" },
  ] },
});
const e1 = await call(`/v1/milestones/${p1.milestones[0].id}/fund`, { method: "POST", token: client.token });
await call(`/v1/escrows/${e1.id}/pay`, { method: "POST", token: client.token });
await waitState(client.token, e1.id, "locked");
await call(`/v1/escrows/${e1.id}/deliver`, { method: "POST", token: worker.token });
await call(`/v1/escrows/${e1.id}/approve`, { method: "POST", token: client.token });
await waitState(client.token, e1.id, "released");

const now = Date.now();
const cred = await call("/v1/income", { method: "POST", token: worker.token, body: {
  from: new Date(now - 3600_000).toISOString(), to: new Date(now + 3600_000).toISOString(),
} });

// P2: funded only, for the live SSE flip
const p2 = await call("/v1/projects", {
  method: "POST", token: client.token,
  body: { title: `SSE deal ${stamp}`, workerHandle, milestones: [{ title: "Batch", amount: "500000000" }] },
});
const e2 = await call(`/v1/milestones/${p2.milestones[0].id}/fund`, { method: "POST", token: client.token });

// P3: claim link
const p3 = await call("/v1/projects", {
  method: "POST", token: client.token,
  body: { title: `Claim deal ${stamp}`, milestones: [{ title: "Batch 1", amount: "200000000" }] },
});
const e3 = await call(`/v1/milestones/${p3.milestones[0].id}/fund`, { method: "POST", token: client.token });
await call(`/v1/escrows/${e3.id}/pay`, { method: "POST", token: client.token });
await waitState(client.token, e3.id, "locked");
const claim = await call("/v1/claims", { method: "POST", token: client.token, body: { escrowId: e3.id } });

const browser = await firefox.launch({ executablePath: process.env.SERIO_FIREFOX ?? "/home/solution/.cache/ms-playwright/firefox-1572/firefox/firefox" });
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript((s) => localStorage.setItem("serio.session.v2", JSON.stringify(s)), {
  token: client.token, user: client.user, method: "handle",
});
const page = await ctx.newPage();
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));

await page.goto(WEB + "/app", { waitUntil: "domcontentloaded" });
await page.getByText(p1.title).first().waitFor({ timeout: 15000 });
console.log("dashboard: project listed");

await page.goto(`${WEB}/app/payouts`, { waitUntil: "domcontentloaded" });
await page.getByRole("heading", { name: "Cash out" }).waitFor({ timeout: 15000 });
await page.fill("#account-name", "Maya Santos");
await page.fill("#account-number", "001234567890");
await page.getByRole("button", { name: /Send payout/ }).click();
await page.getByText(/^SBX-/).first().waitFor({ timeout: 15000 });
console.log("payouts: sandbox payout created");

await page.goto(`${WEB}/app/swap`, { waitUntil: "domcontentloaded" });
await page.getByRole("heading", { name: "Swap assets" }).waitFor({ timeout: 15000 });
await page.fill("#maker", workerHandle);
await page.getByRole("button", { name: /Get quote/ }).click();
await page.getByRole("button", { name: /Create swap/ }).click();
await page.getByText(/one preimage, both legs/).first().waitFor({ timeout: 15000 });
await page.getByText(/Taker receives/).first().waitFor({ timeout: 15000 });
console.log("swap: quote, swap and both invoices");

await page.goto(`${WEB}/app/deal/${p1.id}`, { waitUntil: "domcontentloaded" });
await page.locator('.badge[data-state="released"]').first().waitFor({ timeout: 15000 });
await page.getByText("Payment hash").first().waitFor({ timeout: 10000 });
console.log("deal room: released + receipt hash");

await page.goto(`${WEB}/app/deal/${p2.id}`, { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: /Pay invoice/ }).waitFor({ timeout: 15000 });
console.log("deal room: funded, pay button");
await call(`/v1/escrows/${e2.id}/pay`, { method: "POST", token: client.token });
await page.locator('.badge[data-state="locked"]').first().waitFor({ timeout: 20000 });
console.log("SSE: funded -> locked without reload");

const v = await ctx.newPage();
v.on("pageerror", (e) => errors.push("verify pageerror: " + e.message));
await v.goto(`${WEB}/verify/${cred.id}`, { waitUntil: "domcontentloaded" });
await v.getByRole("heading", { name: "Valid." }).waitFor({ timeout: 15000 });
console.log("verify: Valid.");

const wctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
await wctx.addInitScript((s) => localStorage.setItem("serio.session.v2", JSON.stringify(s)), {
  token: sari.token, user: sari.user, method: "handle",
});
const w = await wctx.newPage();
w.on("pageerror", (e) => errors.push("claim pageerror: " + e.message));
await w.goto(`${WEB}/claim/${claim.token}`, { waitUntil: "domcontentloaded" });
await w.getByRole("button", { name: /Claim .* CKB/ }).click();
await w.waitForURL("**/app", { timeout: 20000 });
console.log("claim: redeemed, redirected to /app");

await w.goto(`${WEB}/claim/${claim.token}`, { waitUntil: "domcontentloaded" });
await w.getByRole("heading", { name: "Already claimed." }).waitFor({ timeout: 15000 });
console.log("claim: second attempt blocked honestly");

await browser.close();
const filtered = errors.filter((e) => !/favicon|404|Failed to load resource/i.test(e));
console.log("console errors:", filtered.length, filtered.slice(0, 5));
if (filtered.length) throw new Error("console errors");
console.log("UI E2E PASS");
