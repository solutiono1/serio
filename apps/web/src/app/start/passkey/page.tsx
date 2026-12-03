"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorNote, PendingNote } from "@/components/ui/ErrorNote";
import { PasskeyIcon } from "@/components/icons";
import { api, type Role } from "@/lib/api";
import { session as store } from "@/lib/session";
import { createPasskey, isWebAuthnSupported } from "@/lib/webauthn";

export default function PasskeyStart() {
  const router = useRouter();
  const [handle, setHandle] = useState("");
  const [role, setRole] = useState<Role>("client");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onCreate() {
    setError(null);

    if (handle.trim().length < 3) {
      setError("Pick a handle with at least 3 characters.");
      return;
    }
    if (!isWebAuthnSupported()) {
      setError(
        "This browser doesn't support passkeys. Use a current Chrome, Safari, Edge or Firefox, or connect a wallet instead."
      );
      return;
    }

    setBusy(true);
    try {
      const passkey = await createPasskey(handle.trim());
      const created = await api.createSession(handle.trim(), role);
      store.set({
        token: created.token,
        user: created.user,
        method: "passkey",
        passkey,
      });
      router.push("/app");
    } catch (err) {
      setBusy(false);
      const message = err instanceof Error ? err.message : "Could not create a passkey.";
      setError(
        message.toLowerCase().includes("not allowed")
          ? "Cancelled, or your device declined. Try again."
          : message
      );
    }
  }

  return (
    <main className="shell page">
      <Link href="/start" className="back">
        ← back
      </Link>
      <PasskeyIcon size={32} />
      <h1>Create your identity</h1>
      <p className="lede">
        Your device creates a passkey. Serio never sees it, and there&apos;s nothing to write down.
      </p>

      <div style={{ maxWidth: 440, marginTop: 24 }}>
        <div className="field" style={{ marginBottom: 20 }}>
          <label htmlFor="handle">Handle</label>
          <input
            id="handle"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="maya"
            autoComplete="off"
            disabled={busy}
          />
          <span className="field-hint">Shown to clients and workers. Not your legal name.</span>
        </div>

        <div className="field" style={{ marginBottom: 24 }}>
          <label htmlFor="role">You are</label>
          <select
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            disabled={busy}
          >
            <option value="client">A client — I fund the work</option>
            <option value="worker">A worker — I get paid</option>
          </select>
        </div>

        {error ? <ErrorNote>{error}</ErrorNote> : null}

        <div className="cta-pair" style={{ marginTop: 16 }}>
          <button className="raised" onClick={() => void onCreate()} disabled={busy} aria-disabled={busy}>
            <span className="raised-face">{busy ? "Waiting for your device…" : "Create passkey"}</span>
          </button>
        </div>
      </div>

      <div style={{ marginTop: 40, maxWidth: 560 }}>
        <PendingNote>
          The passkey ceremony is real and runs on your device. The API still trusts the handle
          alone (internal/api.md, Auth) — server-side WebAuthn verification is the next auth step.
        </PendingNote>
      </div>
    </main>
  );
}
