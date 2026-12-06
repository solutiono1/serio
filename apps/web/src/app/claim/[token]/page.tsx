"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EscrowBadge } from "@/components/ui/EscrowBadge";
import { ErrorNote } from "@/components/ui/ErrorNote";
import { ReleasedIcon } from "@/components/icons";
import { api, type ClaimStatus } from "@/lib/api";
import { formatCkb } from "@/lib/money";
import { session as store } from "@/lib/session";
import { useSession } from "@/lib/useSession";
import { createPasskey, getAssertion, isWebAuthnSupported } from "@/lib/webauthn";

export default function ClaimPayout() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const { session } = useSession();
  const [preview, setPreview] = useState<ClaimStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [handle, setHandle] = useState("");
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    let live = true;
    api
      .previewClaim(params.token)
      .then((data) => live && setPreview(data))
      .catch(
        (err) =>
          live &&
          setError(
            err && typeof err === "object" && "status" in err && err.status === 404
              ? "This claim link is not valid, or it has already been used."
              : err instanceof Error
                ? err.message
                : "Could not read this claim link."
          )
      );
    return () => {
      live = false;
    };
  }, [params.token]);

  async function claim() {
    setError(null);
    setClaiming(true);
    try {
      let token = session?.token;

      if (!token) {
        const name = handle.trim();
        if (name.length < 3) throw new Error("Pick a handle with at least 3 characters.");

        // A real passkey identity: server challenge, device signature, server verification.
        // If the handle already has a passkey, this device signs in instead of registering.
        let passkey = false;
        if (isWebAuthnSupported()) {
          try {
            const { options } = await api.passkeyRegisterOptions(name, "worker");
            const response = await createPasskey(options as never);
            const created = await api.passkeyRegisterVerify(name, response);
            store.set({
              token: created.token,
              user: created.user,
              method: "passkey",
              session: created.session,
            });
            token = created.token;
            passkey = true;
          } catch (registerError) {
            const message = registerError instanceof Error ? registerError.message.toLowerCase() : "";
            if (message.includes("already has a passkey")) {
              const { options } = await api.passkeyLoginOptions(name);
              const response = await getAssertion(options as never);
              const created = await api.passkeyLoginVerify(name, response);
              store.set({
                token: created.token,
                user: created.user,
                method: "passkey",
                session: created.session,
              });
              token = created.token;
              passkey = true;
            }
            // Any other failure (device declined, no authenticator): fall through to a handle
            // session so the payout is not blocked by a browser capability.
          }
        }

        if (!passkey) {
          const created = await api.createSession(name, "worker");
          store.set({ token: created.token, user: created.user, method: "handle" });
          token = created.token;
        }
      }

      if (!token) throw new Error("Could not establish a session.");
      await api.redeemClaim(token, params.token);
      router.push("/app");
    } catch (err) {
      if (err && typeof err === "object" && "status" in err && err.status === 409) {
        setError("This link was already claimed. If that wasn't you, it isn't valid anymore.");
        void api.previewClaim(params.token).then(setPreview);
      } else {
        setError(err instanceof Error ? err.message : "Could not claim this payout.");
      }
      setClaiming(false);
    }
  }

  return (
    <main className="shell page">
      <Link href="/" className="back">
        ← serio
      </Link>

      {error && !preview ? (
        <>
          <h1>Claim unavailable.</h1>
          <div style={{ maxWidth: 520, marginTop: 24 }}>
            <ErrorNote>{error}</ErrorNote>
          </div>
        </>
      ) : !preview ? (
        <h1>Checking the link…</h1>
      ) : preview.redeemedAt ? (
        <>
          <ReleasedIcon size={32} />
          <h1>Already claimed.</h1>
          <p className="lede" style={{ maxWidth: "48ch" }}>
            This payout for {preview.projectTitle} was claimed on{" "}
            {new Date(preview.redeemedAt).toLocaleString()}. Single-use links can&apos;t be reused —
            if that wasn&apos;t you, the money went to whoever had the link first.
          </p>
        </>
      ) : (
        <>
          <span className="kicker" style={{ marginBottom: 16, display: "inline-flex" }}>
            {preview.projectTitle}
          </span>
          {preview.state === "released" ? (
            <>
              <h1>You&apos;ve been paid.</h1>
              <p className="lede" style={{ maxWidth: "42ch" }}>
                {formatCkb(preview.amount)} {preview.currency} is waiting for you. One tap to claim it — no
                app, no wallet to install first.
              </p>
            </>
          ) : (
            <>
              <h1>You&apos;ve been invited.</h1>
              <p className="lede" style={{ maxWidth: "42ch" }}>
                {formatCkb(preview.amount)} {preview.currency} is locked for this work. Claim your spot —
                no app, no wallet to install first. Payout lands the moment it&apos;s approved.
              </p>
            </>
          )}

          <div className="deal-room-grid" style={{ marginTop: 32 }}>
            <div>
              {!session ? (
                <div className="field" style={{ maxWidth: 360, marginBottom: 20 }}>
                  <label htmlFor="handle">Pick a handle</label>
                  <input
                    id="handle"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="maya"
                    autoComplete="off"
                  />
                  <span className="field-hint">
                    Your device makes a passkey at the same time, where it can.
                  </span>
                </div>
              ) : null}

              {error ? (
                <div style={{ marginBottom: 20, maxWidth: 440 }}>
                  <ErrorNote>{error}</ErrorNote>
                </div>
              ) : null}

              <button
                className="raised"
                onClick={() => void claim()}
                disabled={claiming}
                aria-disabled={claiming}
              >
                <span className="raised-face">
                  {claiming ? "Claiming…" : `Claim ${formatCkb(preview.amount)} ${preview.currency}`}
                </span>
              </button>

              <p
                style={{
                  marginTop: 20,
                  fontFamily: "var(--font-mono)",
                  fontSize: 11,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--muted)",
                }}
              >
                Expires {new Date(preview.expiresAt).toLocaleDateString()} · single use
              </p>
            </div>

            <div className="receipt">
              <div className="receipt-top">
                <span>Payout</span>
                <EscrowBadge state={preview.state} />
              </div>
              <div className="receipt-amount">{formatCkb(preview.amount)}</div>
              <div className="receipt-unit">{preview.currency}</div>
              <div className="receipt-rows">
                <div>
                  <dt>For</dt>
                  <dd>{preview.projectTitle}</dd>
                </div>
                <div>
                  <dt>Escrow</dt>
                  <dd>{preview.escrowId.slice(0, 8)}…</dd>
                </div>
              </div>
              <div className="receipt-foot">
                <ReleasedIcon size={24} />
                <span>Claiming points it at your wallet</span>
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
