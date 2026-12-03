/**
 * Real WebAuthn registration ceremony (no server — challenge is locally random, which is
 * fine for now since nothing server-side verifies it yet; auth.createPasskeyIdentity from
 * architecture.md §6 will own a real challenge once it exists).
 *
 * Also the PRF spike referenced in 00-SESSION-BRIEF.md open question #1: we ask for the
 * `prf` extension during creation and report back whether the authenticator granted it.
 * This can only be answered by a real authenticator (Touch ID / Windows Hello / security
 * key) exercising the flow in a browser — it cannot be verified headlessly.
 */

function toBase64Url(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined" &&
    typeof navigator.credentials?.create === "function"
  );
}

export type CreatePasskeyResult = {
  credentialId: string;
  publicKey: string;
  prfSupported: boolean;
};

export async function createPasskey(handle: string): Promise<CreatePasskeyResult> {
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const userId = crypto.getRandomValues(new Uint8Array(16));

  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: "Serio", id: window.location.hostname },
      user: { id: userId, name: handle, displayName: handle },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 }, // ES256
        { type: "public-key", alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        residentKey: "required",
        userVerification: "required",
      },
      attestation: "none",
      extensions: { prf: {} } as AuthenticationExtensionsClientInputs,
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error("No credential returned");
  }

  const response = credential.response as AuthenticatorAttestationResponse;
  const publicKeyBuf =
    typeof response.getPublicKey === "function" ? response.getPublicKey() : null;

  const extResults = credential.getClientExtensionResults() as {
    prf?: { enabled?: boolean };
  };

  return {
    credentialId: toBase64Url(credential.rawId),
    publicKey: publicKeyBuf ? toBase64Url(publicKeyBuf) : "",
    prfSupported: Boolean(extResults.prf?.enabled),
  };
}
