"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorNote } from "@/components/ui/ErrorNote";
import { PasskeyIcon } from "@/components/icons";
import { api, type Role } from "@/lib/api";
import { session as store } from "@/lib/session";
import { createPasskey, getAssertion, isWebAuthnSupported } from "@/lib/webauthn";

type Mode = "create" | "signin";

export default function PasskeyStart() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("create");
  const [handle, setHandle] = useState("");
  const [role, setRole] = useState<Role>("client");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  async function onSubmit() {
    setError(null);

    const name = handle.trim().toLowerCase();
    if (name.length < 3) {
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
      if (mode === "create") {
        const { options } = await api.passkeyRegisterOptions(name, role);
        const response = await createPasskey(options as never);
        const created = await api.passkeyRegisterVerify(name, response);
        store.set({
          token: created.token,
          user: created.user,
          method: "passkey",
          session: created.session,
        });
      } else {
        const { options } = await api.passkeyLoginOptions(name);
        const response = await getAssertion(options as never);
        const created = await api.passkeyLoginVerify(name, response);
        store.set({
          token: created.token,
          user: created.user,
          method: "passkey",
          session: created.session,
        });
      }
      router.push("/app");
    } catch (err) {
      setBusy(false);
      const message = err instanceof Error ? err.message : "Could not complete the passkey ceremony.";
      setError(
        message.toLowerCase().includes("not allowed")
          ? "Cancelled, or your device declined. Try again."
          : message
      );
    }
  }

  const creating = mode === "create";

  return (
    <main className="shell page">
      <Link href="/start" className="back">
        ← back
      </Link>
      <PasskeyIcon size={32} />
      <h1>{creating ? "Create your identity" : "Sign in with your passkey"}</h1>
      <p className="lede">
        {creating
          ? "Your device creates a passkey. Serio stores only the public half and verifies every signature it makes."
          : "Your device signs a challenge from Serio. Nothing leaves the device except the signature."}
      </p>

      <div style={{ maxWidth: 440, marginTop: 24 }}>
        <div className="field" style={{ marginBottom: 20 }}>
          <label htmlFor="handle">Handle</label>
          <input
            id="handle"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="maya"
            autoComplete="username webauthn"
            disabled={busy}
          />
          <span className="field-hint">Shown to clients and workers. Not your legal name.</span>
        </div>

        {creating ? (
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
        ) : null}

        {error ? <ErrorNote>{error}</ErrorNote> : null}

        <div className="cta-pair" style={{ marginTop: 16 }}>
          <button className="raised" onClick={() => void onSubmit()} disabled={busy} aria-disabled={busy}>
            <span className="raised-face">
              {busy
                ? "Waiting for your device…"
                : creating
                  ? "Create passkey"
                  : "Sign in"}
            </span>
          </button>
        </div>

        <p className="field-hint" style={{ marginTop: 20 }}>
          {creating ? "Already have a passkey? " : "New here? "}
          <button
            type="button"
            onClick={() => switchMode(creating ? "signin" : "create")}
            style={{ textDecoration: "underline", background: "none", border: 0, padding: 0, font: "inherit", cursor: "pointer" }}
          >
            {creating ? "Sign in instead" : "Create one"}
          </button>
        </p>
      </div>
    </main>
  );
}
