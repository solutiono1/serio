/**
 * The signed-in session: a real API token from POST /v1/dev/session plus the user it belongs to.
 *
 * Dev sessions stand in for passkey auth until the API verifies WebAuthn (internal/api.md, Auth).
 * The passkey ceremony on /start/passkey is real and runs on the device; what the server trusts
 * today is the handle, so treat this as an identity convenience, not an authorization boundary.
 */

import type { Role, User } from "./api";

const KEY = "serio.session.v2";

export type Session = {
  token: string;
  user: User;
  /** How this session was established, for display and for the eventual real auth swap. */
  method: "passkey" | "wallet" | "handle";
  /** Set when a passkey was created on this device for this handle. */
  passkey?: { credentialId: string; publicKey: string; prfSupported: boolean };
  /** Set when a CKB wallet signed the connect challenge. */
  wallet?: { address: string; pubkey: string };
};

function read(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (!parsed?.token || !parsed?.user) return null;
    return parsed;
  } catch {
    return null;
  }
}

export const session = {
  get: read,
  set(value: Session) {
    window.localStorage.setItem(KEY, JSON.stringify(value));
    window.dispatchEvent(new Event("serio:session"));
  },
  clear() {
    window.localStorage.removeItem(KEY);
    window.dispatchEvent(new Event("serio:session"));
  },
};

export function roleLabel(role: Role): string {
  if (role === "client") return "Client";
  if (role === "worker") return "Worker";
  return "Lender";
}
