/**
 * Lender SDK test — signs a credential with the same code the API uses, then verifies it through
 * the SDK. Set SERIO_CREDENTIAL_URL to also verify a live public link.
 */
import { randomHex, signPayload, type CredentialPayload } from "@serio/shared";
import { verifyCredentialDocument, verifyCredentialUrl, type CredentialDocument } from "../src/index";

function ok(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`FAIL ${message}`);
}

const privateKey = randomHex(32);
const payload: CredentialPayload = {
  v: 1,
  issuer: "serio",
  subject: "maya",
  period: { from: "2026-11-01T00:00:00.000Z", to: "2026-12-01T00:00:00.000Z" },
  total: "12.00000000",
  count: 2,
  currency: "CKB",
  issued_at: "2026-12-03T00:00:00.000Z",
};
const { signature, publicKey } = signPayload(payload, privateKey);

const document: CredentialDocument = {
  ...payload,
  credentialId: "11111111-1111-4111-8111-111111111111",
  signature,
  publicKey,
};

const good = verifyCredentialDocument(document);
ok(good.valid, "signed credential verifies");
ok(good.totalCkb === 12, "total converts to CKB");
ok(good.subject === "maya", "subject preserved");
console.log("PASS valid credential");

const tampered = verifyCredentialDocument({ ...document, total: "120.00000000" });
ok(!tampered.valid && /signature/.test(tampered.reason ?? ""), "tampered total rejected");
console.log("PASS tampered payload rejected");

const wrongKey = verifyCredentialDocument({ ...document, publicKey: randomHex(32) });
ok(!wrongKey.valid, "wrong issuer key rejected");

const wrongSubject = verifyCredentialDocument(document, { expectSubject: "arif" });
ok(!wrongSubject.valid && /issued to/.test(wrongSubject.reason ?? ""), "subject check enforced");

const floor = verifyCredentialDocument(document, { minTotalCkb: 50 });
ok(!floor.valid && /floor/.test(floor.reason ?? ""), "minimum total enforced");

const fresh = verifyCredentialDocument(document, { periodEndsAfter: new Date("2025-01-01") });
ok(fresh.valid, "recency check passes for a recent period");
console.log("PASS policy checks (subject, floor, recency)");

const live = process.env.SERIO_CREDENTIAL_URL;
if (live) {
  const result = await verifyCredentialUrl(live);
  ok(result.valid, `live credential verifies: ${result.reason ?? ""}`);
  console.log(`PASS live link ${live} → ${result.subject} ${result.total} ${result.currency}`);
} else {
  console.log("SKIP live link (set SERIO_CREDENTIAL_URL to a /verify/<id> URL)");
}

console.log("\nPASS lender SDK");
