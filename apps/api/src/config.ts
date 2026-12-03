if (!process.env.SERIO_TEST) {
  try {
    process.loadEnvFile();
  } catch {
    // .env is optional in CI
  }
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 8787),
  clientRpc: process.env.CLIENT_RPC ?? "http://127.0.0.1:8227/",
  relayRpc: process.env.RELAY_RPC ?? "http://127.0.0.1:8237/",
  workerRpc: process.env.WORKER_RPC ?? "http://127.0.0.1:8247/",
  preimageSealKey: required("PREIMAGE_SEAL_KEY"),
  credentialSigningKey: required("CREDENTIAL_SIGNING_KEY"),
  sessionTtlHours: Number(process.env.SESSION_TTL_HOURS ?? 24),
  sandboxPay: (process.env.SANDBOX_PAY ?? "true") === "true",
  indexerIntervalMs: Number(process.env.INDEXER_INTERVAL_MS ?? 1000),
  claimTtlHours: Number(process.env.CLAIM_TTL_HOURS ?? 168),
  /** Browser origin the app is served from; also the WebAuthn relying party. */
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
  /** CKB node used to read anchor transactions. */
  ckbRpcUrl: process.env.CKB_RPC_URL ?? "https://testnet.ckbapp.dev/",
  /** Block explorer used for anchor links. */
  ckbExplorer: process.env.CKB_EXPLORER ?? "https://testnet.explorer.nervos.org",
  /** Indicative cross-asset rates, `{"CKB-RUSD":"0.42"}`. Not a market feed. */
  fxRates: JSON.parse(
    process.env.FX_RATES ??
      '{"CKB-RUSD":"0.42","RUSD-CKB":"2.38095238","CKB-CKB":"1","RUSD-RUSD":"1"}',
  ) as Record<string, string>,
};
