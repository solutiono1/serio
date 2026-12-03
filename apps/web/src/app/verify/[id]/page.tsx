"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ErrorNote } from "@/components/ui/ErrorNote";
import { VerifyIcon, RefundedIcon } from "@/components/icons";
import { api, type Verification } from "@/lib/api";

type State = { kind: "loading" } | { kind: "ok"; data: Verification } | { kind: "bad"; message: string };

export default function VerifyCredential() {
  const params = useParams<{ id: string }>();
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let live = true;
    api
      .verifyCredential(params.id)
      .then((data) => live && setState({ kind: "ok", data }))
      .catch((err) =>
        live &&
        setState({
          kind: "bad",
          // A public, bodyless GET has only one realistic failure: no such credential. Say that
          // plainly rather than surfacing whatever the API's error string happened to be.
          message:
            err && typeof err === "object" && "status" in err && err.status === 0
              ? "Could not reach Serio. Check your connection and try again."
              : "No credential with this id exists.",
        })
      );
    return () => {
      live = false;
    };
  }, [params.id]);

  const valid = state.kind === "ok" && state.data.valid;

  return (
    <main className="shell page">
      <Link href="/" className="back">
        ← serio
      </Link>

      {state.kind === "loading" ? (
        <>
          <h1>Checking…</h1>
          <p className="lede">Recomputing the hash and the issuer signature.</p>
        </>
      ) : state.kind === "bad" ? (
        <>
          <RefundedIcon size={32} />
          <h1>Not verified.</h1>
          <div style={{ maxWidth: 520, marginTop: 24 }}>
            <ErrorNote>{state.message}</ErrorNote>
          </div>
        </>
      ) : (
        <>
          {valid ? <VerifyIcon size={32} /> : <RefundedIcon size={32} />}
          <h1 style={{ color: valid ? "var(--signal)" : "var(--danger)" }}>
            {valid ? "Valid." : "Tampered."}
          </h1>
          <p className="lede" style={{ maxWidth: "52ch" }}>
            {valid
              ? "The issuer signature matches these totals. No account needed to check it."
              : "The signature does not match these totals. Do not trust this credential."}
          </p>

          <div className="receipt" style={{ maxWidth: 560, marginTop: 24 }}>
            <div className="receipt-top">
              <span>Credential</span>
              <span style={{ wordBreak: "break-all" }}>{state.data.credentialId}</span>
            </div>
            <div className="receipt-rows" style={{ marginTop: 16 }}>
              <div>
                <dt>Subject</dt>
                <dd>{state.data.subject}</dd>
              </div>
              <div>
                <dt>Issuer</dt>
                <dd>{state.data.issuer}</dd>
              </div>
              <div>
                <dt>Period</dt>
                <dd>
                  {state.data.period.from.slice(0, 10)} → {state.data.period.to.slice(0, 10)}
                </dd>
              </div>
              <div>
                <dt>Total earned</dt>
                <dd>
                  {state.data.total} {state.data.currency}
                </dd>
              </div>
              <div>
                <dt>Payments</dt>
                <dd>{state.data.count}</dd>
              </div>
              <div>
                <dt>Signature</dt>
                <dd style={{ color: valid ? "var(--signal)" : "var(--danger)" }}>
                  ed25519 · {valid ? "verified" : "failed"}
                </dd>
              </div>
              <div>
                <dt>Anchored</dt>
                <dd>
                  {state.data.anchor ? (
                    <a
                      href={state.data.anchor.explorer}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: "var(--signal)" }}
                    >
                      CKB cell · {state.data.anchor.confirmed ? "committed" : "pending"} ↗
                    </a>
                  ) : (
                    "not anchored"
                  )}
                </dd>
              </div>
            </div>
            <p style={{ fontSize: 13, color: "var(--muted)" }}>
              Issuer key {state.data.publicKey.slice(0, 10)}… · signed over the canonical payload.
              Individual payments are never part of a credential.
              {state.data.anchor
                ? " The digest is written into a CKB cell, so the record cannot be silently rewritten."
                : ""}
            </p>
          </div>
        </>
      )}
    </main>
  );
}
