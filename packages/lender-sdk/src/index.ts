/**
 * Serio lender SDK.
 *
 * A lender receives a credential link (or the JSON itself). This verifies it locally: the payload
 * is re-canonicalised, hashed with SHA-256 and checked against the ed25519 signature. Nothing is
 * trusted from the server's `valid` flag — if Serio disappeared tomorrow, this still works.
 *
 *   const result = await verifyCredentialUrl("https://serio.iamsolution.dev/verify/<id>");
 *   if (result.valid && result.totalCkb >= 500) approve();
 */
import { verifyPayload, type CredentialPayload } from "@serio/shared";

export type CredentialDocument = {
  valid?: boolean;
  credentialId: string;
  v: 1;
  issuer: string;
  subject: string;
  period: { from: string; to: string };
  total: string;
  count: number;
  currency: string;
  issued_at: string;
  signature: string;
  publicKey: string;
  issuedAt?: string;
};

export type VerificationResult = {
  valid: boolean;
  reason?: string;
  credentialId: string;
  issuer: string;
  subject: string;
  period: { from: string; to: string };
  total: string;
  totalCkb: number;
  count: number;
  currency: string;
  issuedAt: string;
  issuerKey: string;
};

export type VerifyOptions = {
  /** Reject a credential issued to anyone else. */
  expectSubject?: string;
  /** Reject a credential whose total is below this many CKB. */
  minTotalCkb?: number;
  /** Reject a credential whose period ends before this instant. */
  periodEndsAfter?: Date;
  fetchImpl?: typeof fetch;
};

function payloadOf(document: CredentialDocument): CredentialPayload {
  return {
    v: document.v,
    issuer: document.issuer,
    subject: document.subject,
    period: { from: document.period.from, to: document.period.to },
    total: document.total,
    count: document.count,
    currency: document.currency,
    issued_at: document.issued_at,
  };
}

function ckbToNumber(total: string): number {
  const [whole, fraction = ""] = total.split(".");
  return Number(whole) + Number(`0.${fraction || "0"}`);
}

function invalid(document: Partial<CredentialDocument>, reason: string): VerificationResult {
  return {
    valid: false,
    reason,
    credentialId: document.credentialId ?? "",
    issuer: document.issuer ?? "",
    subject: document.subject ?? "",
    period: document.period ?? { from: "", to: "" },
    total: document.total ?? "",
    totalCkb: 0,
    count: document.count ?? 0,
    currency: document.currency ?? "",
    issuedAt: document.issued_at ?? "",
    issuerKey: document.publicKey ?? "",
  };
}

/** Verify an already-fetched credential document. */
export function verifyCredentialDocument(
  document: CredentialDocument,
  options: VerifyOptions = {},
): VerificationResult {
  if (!document || typeof document !== "object") return invalid({}, "not a credential document");
  if (!document.signature || !document.publicKey) {
    return invalid(document, "missing signature or issuer key");
  }
  if (document.issuer !== "serio") return invalid(document, "unknown issuer");

  const signed = verifyPayload(payloadOf(document), document.signature, document.publicKey);
  if (!signed) return invalid(document, "signature does not match the payload");

  const result: VerificationResult = {
    valid: true,
    credentialId: document.credentialId,
    issuer: document.issuer,
    subject: document.subject,
    period: document.period,
    total: document.total,
    totalCkb: ckbToNumber(document.total),
    count: document.count,
    currency: document.currency,
    issuedAt: document.issued_at,
    issuerKey: document.publicKey,
  };

  if (options.expectSubject && document.subject !== options.expectSubject) {
    return { ...result, valid: false, reason: `issued to ${document.subject}, expected ${options.expectSubject}` };
  }
  if (options.minTotalCkb !== undefined && result.totalCkb < options.minTotalCkb) {
    return { ...result, valid: false, reason: `total ${result.total} is below the ${options.minTotalCkb} CKB floor` };
  }
  if (options.periodEndsAfter && new Date(document.period.to) < options.periodEndsAfter) {
    return { ...result, valid: false, reason: "the credential period is older than required" };
  }

  return result;
}

/**
 * Fetch a credential from a public verify link and verify it locally.
 *
 * Accepts the human page (`/verify/<id>`) or the JSON endpoint (`/api/verify/<id>`). If the first
 * response is HTML, the `/api` variant is tried, so a lender can paste either link.
 */
export async function verifyCredentialUrl(
  url: string,
  options: VerifyOptions = {},
): Promise<VerificationResult> {
  const fetchImpl = options.fetchImpl ?? fetch;

  async function get(target: string): Promise<CredentialDocument | { error: string }> {
    let response: Response;
    try {
      response = await fetchImpl(target, { headers: { accept: "application/json" } });
    } catch (error) {
      return { error: `could not reach ${target}: ${error instanceof Error ? error.message : "network error"}` };
    }
    if (!response.ok) return { error: `credential endpoint returned ${response.status}` };
    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("json")) return { error: "not-json" };
    return (await response.json()) as CredentialDocument;
  }

  let document = await get(url);

  if ("error" in document && document.error === "not-json") {
    const match = url.match(/^(.*)\/verify\/([^/?#]+)\/?$/);
    if (match) {
      const [, origin, id] = match;
      document = await get(`${origin}/api/verify/${id}`);
    }
  }

  if ("error" in document) return invalid({}, document.error);
  return verifyCredentialDocument(document, options);
}
