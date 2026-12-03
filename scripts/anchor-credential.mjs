#!/usr/bin/env node
/**
 * Anchor an income credential in a CKB cell.
 *
 * The API computes the digest (SHA-256 over the canonical payload, signature and issuer key) and
 * verifies the transaction before recording it. This script only sends the transaction, so the
 * signing key stays in the operator's ckb-cli keystore, never in the API container.
 *
 *   CKB_KEYSTORE_PASSWORD=... node scripts/anchor-credential.mjs \
 *     --api https://serio.iamsolution.dev/api \
 *     --id <credential-uuid> --token <session-token> \
 *     --from-account 0x<lock-arg> \
 *     --to-address ckt1... --capacity 100
 */
import { spawnSync } from "node:child_process";

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) {
    if (fallback === undefined) throw new Error(`missing --${name}`);
    return fallback;
  }
  return process.argv[index + 1];
}

const api = arg("api", "http://localhost:3000/api").replace(/\/$/, "");
const id = arg("id");
const token = arg("token");
const fromAccount = arg("from-account");
const toAddress = arg("to-address");
const capacity = arg("capacity", "100");
const ckbUrl = arg("ckb-url", "https://testnet.ckbapp.dev/");
const password = process.env.CKB_KEYSTORE_PASSWORD;

if (!password) throw new Error("set CKB_KEYSTORE_PASSWORD");

async function json(path, options = {}) {
  const response = await fetch(api + path, {
    ...options,
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  });
  const body = await response.json();
  if (!response.ok) throw new Error(`${path} -> ${response.status} ${JSON.stringify(body)}`);
  return body;
}

const intent = await json(`/v1/credentials/${id}/anchor`);
console.log(`credential ${id}`);
console.log(`digest     0x${intent.digest}`);

const transfer = spawnSync(
  "ckb-cli",
  [
    "--url", ckbUrl,
    "wallet", "transfer",
    "--from-account", fromAccount,
    "--to-address", toAddress,
    "--capacity", capacity,
    "--to-data", `0x${intent.digest}`,
    "--output-format", "json",
  ],
  { input: `${password}\n`, encoding: "utf8" },
);

if (transfer.status !== 0) {
  throw new Error(`ckb-cli failed: ${transfer.stderr || transfer.stdout}`);
}

const match = transfer.stdout.match(/0x[0-9a-fA-F]{64}/);
if (!match) throw new Error(`unexpected ckb-cli output: ${transfer.stdout}`);
const txHash = match[0];
console.log(`tx          ${txHash}`);

const recorded = await json(`/v1/credentials/${id}/anchor`, {
  method: "POST",
  body: JSON.stringify({ txHash }),
});
console.log(`anchor      ${recorded.anchor.status} · ${recorded.anchor.confirmed ? "confirmed" : "pending"}`);
console.log(`explorer    https://testnet.explorer.nervos.org/transaction/${txHash}`);
