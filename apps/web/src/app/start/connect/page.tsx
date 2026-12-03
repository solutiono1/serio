"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { connect, signChallenge, verifySignature } from "@joyid/ckb";
import { ErrorNote, PendingNote } from "@/components/ui/ErrorNote";
import { WalletIcon } from "@/components/icons";
import { api, type Role } from "@/lib/api";
import { session as store } from "@/lib/session";

type Step = "idle" | "connecting" | "signing" | "verifying" | "session";

const JOYID = { name: "Serio", network: "testnet" as const };

export default function ConnectWallet() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("idle");
  const [role, setRole] = useState<Role>("worker");
  const [error, setError] = useState<string | null>(null);

  async function onConnect() {
    setError(null);
    setStep("connecting");
    try {
      const auth = await connect(JOYID);

      setStep("signing");
      const nonce = `serio-connect:${crypto.randomUUID()}`;
      const signed = await signChallenge(nonce, auth.address, JOYID);

      setStep("verifying");
      if (!(await verifySignature(signed))) {
        throw new Error("Signature did not verify. Nothing was stored.");
      }

      setStep("session");
      const handle = `ckb-${auth.address.slice(-8)}`;
      const created = await api.createSession(handle, role);
      store.set({
        token: created.token,
        user: created.user,
        method: "wallet",
        wallet: { address: auth.address, pubkey: auth.pubkey },
      });
      router.push("/app");
    } catch (err) {
      setStep("idle");
      setError(err instanceof Error ? err.message : "Could not connect the wallet.");
    }
  }

  const busy = step !== "idle";
  const label =
    step === "connecting"
      ? "Opening JoyID…"
      : step === "signing"
        ? "Waiting for signature…"
        : step === "verifying"
          ? "Verifying…"
          : step === "session"
            ? "Signing you in…"
            : "Connect JoyID";

  return (
    <main className="shell page">
      <Link href="/start" className="back">
        ← back
      </Link>
      <WalletIcon size={32} />
      <h1>Connect a wallet</h1>
      <p className="lede">JoyID today; any CKB wallet via CCC once it&apos;s wired in.</p>

      <div style={{ maxWidth: 440, marginTop: 24 }}>
        <div className="field" style={{ marginBottom: 24 }}>
          <label htmlFor="role">You are</label>
          <select
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            disabled={busy}
          >
            <option value="worker">A worker — I get paid</option>
            <option value="client">A client — I fund the work</option>
          </select>
        </div>

        {error ? <ErrorNote>{error}</ErrorNote> : null}

        <div className="cta-pair" style={{ marginTop: 16 }}>
          <button className="raised" onClick={() => void onConnect()} disabled={busy} aria-disabled={busy}>
            <span className="raised-face">{label}</span>
          </button>
        </div>
      </div>

      <div style={{ marginTop: 40, maxWidth: 560 }}>
        <PendingNote>
          The popup and the signature are real, on CKB testnet, and the signature is checked in your
          browser. The API binds the session to a handle derived from your address until it verifies
          wallet signatures itself.
        </PendingNote>
      </div>
    </main>
  );
}
