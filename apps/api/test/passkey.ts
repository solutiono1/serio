/**
 * Passkey auth e2e — a software authenticator, not a mock.
 *
 * This drives the real endpoints with real WebAuthn payloads: a P-256 key signs the attestation
 * and every assertion, and the server verifies them with @simplewebauthn/server. It exists because
 * a headless browser here cannot open a platform authenticator; the cryptography is the part that
 * must be proven, and it is.
 */
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, randomBytes, sign } from "node:crypto";

process.env.SERIO_TEST = "1";
process.env.PGLITE_DIR = `.data/passkey-${Date.now()}`;
process.env.PREIMAGE_SEAL_KEY = randomBytes(32).toString("hex");
process.env.CREDENTIAL_SIGNING_KEY = randomBytes(32).toString("hex");
process.env.SANDBOX_PAY = "true";
process.env.INDEXER_INTERVAL_MS = "500";
process.env.WEB_ORIGIN = "http://localhost:3000";

const { serve } = await import("@hono/node-server");
const { migrate } = await import("@serio/db");
const { app } = await import("../src/app");

const PORT = 8798;
const base = `http://127.0.0.1:${PORT}`;
const ORIGIN = "http://localhost:3000";
const RP_ID = "localhost";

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

// ---------- minimal CBOR (the subset WebAuthn needs) ----------

function head(major: number, length: number): Buffer {
  if (length < 24) return Buffer.from([(major << 5) | length]);
  if (length < 0x100) return Buffer.from([(major << 5) | 24, length]);
  if (length < 0x10000) {
    const b = Buffer.alloc(3);
    b[0] = (major << 5) | 25;
    b.writeUInt16BE(length, 1);
    return b;
  }
  const b = Buffer.alloc(5);
  b[0] = (major << 5) | 26;
  b.writeUInt32BE(length, 1);
  return b;
}

function cbor(value: unknown): Buffer {
  if (typeof value === "number") {
    return value >= 0 ? head(0, value) : head(1, -1 - value);
  }
  if (typeof value === "string") {
    const bytes = Buffer.from(value, "utf8");
    return Buffer.concat([head(3, bytes.length), bytes]);
  }
  if (value instanceof Uint8Array) {
    return Buffer.concat([head(2, value.length), Buffer.from(value)]);
  }
  if (value instanceof Map) {
    const parts = [head(5, value.size)];
    for (const [key, entry] of value) parts.push(cbor(key), cbor(entry));
    return Buffer.concat(parts);
  }
  throw new Error("unsupported CBOR value");
}

const b64url = (value: Buffer | Uint8Array) => Buffer.from(value).toString("base64url");

// ---------- software authenticator ----------

type Authenticator = {
  credentialId: Buffer;
  privateKey: ReturnType<typeof createPrivateKey>;
  coseKey: Buffer;
  counter: number;
};

function newAuthenticator(): Authenticator {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = publicKey.export({ format: "jwk" }) as { x: string; y: string };
  const coseKey = cbor(
    new Map<number, unknown>([
      [1, 2], // kty: EC2
      [3, -7], // alg: ES256
      [-1, 1], // crv: P-256
      [-2, Buffer.from(jwk.x, "base64url")],
      [-3, Buffer.from(jwk.y, "base64url")],
    ]),
  );
  return {
    credentialId: randomBytes(16),
    privateKey: createPrivateKey(privateKey.export({ format: "pem", type: "pkcs8" })),
    coseKey,
    counter: 0,
  };
}

function registrationResponse(auth: Authenticator, challenge: string) {
  const clientDataJSON = Buffer.from(
    JSON.stringify({ type: "webauthn.create", challenge, origin: ORIGIN, crossOrigin: false }),
  );
  const rpIdHash = createHash("sha256").update(RP_ID).digest();
  const flags = Buffer.from([0x45]); // user present | user verified | attested credential data
  const counter = Buffer.alloc(4);
  const aaguid = Buffer.alloc(16);
  const idLength = Buffer.alloc(2);
  idLength.writeUInt16BE(auth.credentialId.length);
  const authData = Buffer.concat([
    rpIdHash,
    flags,
    counter,
    aaguid,
    idLength,
    auth.credentialId,
    auth.coseKey,
  ]);
  const attestationObject = cbor(
    new Map<string, unknown>([
      ["fmt", "none"],
      ["attStmt", new Map()],
      ["authData", authData],
    ]),
  );
  return {
    id: b64url(auth.credentialId),
    rawId: b64url(auth.credentialId),
    type: "public-key",
    response: {
      clientDataJSON: b64url(clientDataJSON),
      attestationObject: b64url(attestationObject),
    },
    clientExtensionResults: {},
  };
}

function assertionResponse(auth: Authenticator, challenge: string, userHandle: string, tamper = false) {
  const clientDataJSON = Buffer.from(
    JSON.stringify({ type: "webauthn.get", challenge, origin: ORIGIN, crossOrigin: false }),
  );
  auth.counter += 1;
  const rpIdHash = createHash("sha256").update(RP_ID).digest();
  const counter = Buffer.alloc(4);
  counter.writeUInt32BE(auth.counter);
  const authData = Buffer.concat([rpIdHash, Buffer.from([0x05]), counter]);
  const signed = Buffer.concat([authData, createHash("sha256").update(clientDataJSON).digest()]);
  let signature = sign("sha256", signed, auth.privateKey);
  if (tamper) signature = Buffer.concat([signature.subarray(0, signature.length - 1), Buffer.from([0x00])]);
  return {
    id: b64url(auth.credentialId),
    rawId: b64url(auth.credentialId),
    type: "public-key",
    response: {
      clientDataJSON: b64url(clientDataJSON),
      authenticatorData: b64url(authData),
      signature: b64url(signature),
      userHandle: b64url(Buffer.from(userHandle, "utf8")),
    },
    clientExtensionResults: {},
  };
}

// ---------- flow ----------

const handle = `passkey${randomBytes(3).toString("hex")}`;
const auth = newAuthenticator();

const registerOptions = await call("/v1/auth/register/options", {
  body: { handle, role: "worker" },
});
ok(registerOptions.status === 200, `register options ${registerOptions.status}`);
const challenge = registerOptions.json.options.challenge as string;
ok(typeof challenge === "string" && challenge.length > 20, "server issued a challenge");
ok(registerOptions.json.options.rp.id === RP_ID, "rp id matches");
console.log("PASS registration options");

const registered = await call("/v1/auth/register/verify", {
  body: { handle, response: registrationResponse(auth, challenge) },
});
ok(registered.status === 201, `register verify ${registered.status} ${JSON.stringify(registered.json)}`);
ok(registered.json.session.scope === "passkey", "session is passkey-scoped");
ok(registered.json.session.credentialId === b64url(auth.credentialId), "session bound to credential");
console.log("PASS registration verified, passkey-scoped session issued");

// the challenge is single-use
const replay = await call("/v1/auth/register/verify", {
  body: { handle, response: registrationResponse(auth, challenge) },
});
ok(replay.status === 401, `replayed registration rejected (${replay.status})`);
console.log("PASS replayed registration challenge rejected");

// duplicate handle with a passkey cannot be re-registered
const taken = await call("/v1/auth/register/options", { body: { handle } });
ok(taken.status === 409, `handle already claimed (${taken.status})`);
console.log("PASS duplicate handle rejected");

// login with a real assertion
const loginOptions = await call("/v1/auth/login/options", { body: { handle } });
ok(loginOptions.status === 200, `login options ${loginOptions.status}`);
ok(
  Array.isArray(loginOptions.json.options.allowCredentials) &&
    loginOptions.json.options.allowCredentials.length === 1,
  "login offers the registered credential",
);
const loginChallenge = loginOptions.json.options.challenge as string;
const loggedIn = await call("/v1/auth/login/verify", {
  body: { handle, response: assertionResponse(auth, loginChallenge, registerOptions.json.userId) },
});
ok(loggedIn.status === 201, `login verify ${loggedIn.status} ${JSON.stringify(loggedIn.json)}`);
const token = loggedIn.json.token as string;
console.log("PASS assertion verified, session issued");

const me = await call("/v1/me", { token });
ok(me.status === 200 && me.json.handle === handle, "session token works");
const sessionInfo = await call("/v1/auth/session", { token });
ok(sessionInfo.json.scope === "passkey", "session reports passkey scope");
console.log("PASS session token and scope");

// a tampered signature must fail
const login2 = await call("/v1/auth/login/options", { body: { handle } });
const tampered = await call("/v1/auth/login/verify", {
  body: {
    handle,
    response: assertionResponse(auth, login2.json.options.challenge, registerOptions.json.userId, true),
  },
});
ok(tampered.status === 401, `tampered assertion rejected (${tampered.status})`);
console.log("PASS tampered assertion rejected");

// wrong handle cannot use someone else's credential
const other = `passkey${randomBytes(3).toString("hex")}`;
const otherOptions = await call("/v1/auth/register/options", { body: { handle: other } });
const otherAuth = newAuthenticator();
const otherRegistered = await call("/v1/auth/register/verify", {
  body: { handle: other, response: registrationResponse(otherAuth, otherOptions.json.options.challenge) },
});
ok(otherRegistered.status === 201, "second identity registered");
const crossLogin = await call("/v1/auth/login/options", { body: { handle: other } });
const crossAttempt = await call("/v1/auth/login/verify", {
  body: {
    handle: other,
    response: assertionResponse(auth, crossLogin.json.options.challenge, registerOptions.json.userId),
  },
});
ok(crossAttempt.status === 401, `credential of another handle rejected (${crossAttempt.status})`);
console.log("PASS credential bound to its own handle");

// scoped wallet binding + session listing/revocation
const bound = await call("/v1/auth/wallet", {
  method: "POST",
  token,
  body: { address: "ckt1qzda0cr08m85hc8jlnfp3zerx8q6f8wq7x3v3v0" },
});
ok(bound.status === 200 && bound.json.wallet?.startsWith("ckt1"), "wallet bound to session");

const list = await call("/v1/auth/sessions", { token });
ok(list.status === 200 && list.json.length >= 1, "sessions listed");
ok(list.json.some((s: Json) => s.current === true && s.wallet?.startsWith("ckt1")), "current session flagged");

const toRevoke = list.json.find((s: Json) => !s.current);
if (toRevoke) {
  const revoked = await call(`/v1/auth/sessions/${toRevoke.id}`, { method: "DELETE", token });
  ok(revoked.status === 200, "session revoked");
}
console.log("PASS wallet scope, session listing, revocation");

server.close();
console.log("\nPASS passkey auth — registration, assertion, replay, cross-handle, scope, revocation");
process.exit(0);
