import { ed25519 } from "@noble/curves/ed25519.js";
import { createHash, randomBytes } from "node:crypto";

export function bytesToHex(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("hex");
}

export function hexToBytes(hex: string): Uint8Array {
  return Uint8Array.from(Buffer.from(hex.replace(/^0x/, ""), "hex"));
}

export function sha256Hex(input: string | Uint8Array): string {
  return createHash("sha256").update(input).digest("hex");
}

export function randomHex(bytes = 32): string {
  return randomBytes(bytes).toString("hex");
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/** Stable JSON: sorted keys, no whitespace, undefined dropped. */
export function canonicalize(value: unknown): string {
  return JSON.stringify(canon(value));
}

function canon(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canon);
  if (value && typeof value === "object") {
    const source = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(source).sort()) {
      if (source[key] !== undefined) out[key] = canon(source[key]);
    }
    return out;
  }
  return value;
}

export type CredentialPayload = {
  v: 1;
  issuer: string;
  subject: string;
  period: { from: string; to: string };
  total: string;
  count: number;
  currency: string;
  issued_at: string;
};

export function signPayload(
  payload: CredentialPayload,
  privateKeyHex: string,
): { signature: string; publicKey: string } {
  const privateKey = hexToBytes(privateKeyHex);
  const publicKey = ed25519.getPublicKey(privateKey);
  const digest = hexToBytes(sha256Hex(canonicalize(payload)));
  const signature = ed25519.sign(digest, privateKey);
  return { signature: bytesToHex(signature), publicKey: bytesToHex(publicKey) };
}

export function verifyPayload(
  payload: CredentialPayload,
  signatureHex: string,
  publicKeyHex: string,
): boolean {
  try {
    const digest = hexToBytes(sha256Hex(canonicalize(payload)));
    return ed25519.verify(
      hexToBytes(signatureHex),
      digest,
      hexToBytes(publicKeyHex),
    );
  } catch {
    return false;
  }
}

export function publicKeyFromPrivate(privateKeyHex: string): string {
  return bytesToHex(ed25519.getPublicKey(hexToBytes(privateKeyHex)));
}

export const SHANNONS_PER_CKB = 100_000_000n;

export function shannonsToCkb(amount: string | bigint): number {
  return Number(BigInt(amount)) / Number(SHANNONS_PER_CKB);
}

export function toHexAmount(amount: string | bigint): string {
  return `0x${BigInt(amount).toString(16)}`;
}

export * from "./assets";
