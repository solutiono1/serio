"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorNote } from "@/components/ui/ErrorNote";
import { StatTile } from "@/components/ui/StatTile";
import { CredentialIcon } from "@/components/icons";
import { api, type Credential } from "@/lib/api";
import { formatCkbDecimal } from "@/lib/money";
import { useSession } from "@/lib/useSession";

function monthsAgo(n: number): string {
  const date = new Date();
  date.setMonth(date.getMonth() - n);
  return date.toISOString().slice(0, 10);
}

/** A bare "YYYY-MM-DD" parses as midnight UTC, which silently excludes anything paid later that
 * same day. "To" means the whole day, so push it to the last instant before the next one. */
function endOfDayIso(dateOnly: string): string {
  const end = new Date(dateOnly);
  end.setUTCDate(end.getUTCDate() + 1);
  end.setUTCMilliseconds(end.getUTCMilliseconds() - 1);
  return end.toISOString();
}

export default function IncomePage() {
  const { session, ready } = useSession();
  const [from, setFrom] = useState(monthsAgo(12));
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const [credentials, setCredentials] = useState<Credential[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [issuing, setIssuing] = useState(false);

  const load = useCallback(async () => {
    if (!session) return;
    try {
      setCredentials(await api.listCredentials(session.token));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your credentials.");
    }
  }, [session]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!ready || !session) return null;

  async function issue() {
    setIssuing(true);
    setError(null);
    try {
      await api.issueCredential(
        session!.token,
        new Date(from).toISOString(),
        endOfDayIso(to)
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not issue a credential.");
    } finally {
      setIssuing(false);
    }
  }

  const latest = credentials?.[0];

  return (
    <>
      <div>
        <div className="app-head" style={{ marginBottom: 16 }}>
          <h1>Income proof</h1>
        </div>
        <p className="lede" style={{ maxWidth: "56ch" }}>
          A signed statement of what you earned. Lenders see the totals, never who paid you or what
          for.
        </p>
      </div>

      {error ? <ErrorNote onRetry={() => void load()}>{error}</ErrorNote> : null}

      <div className="form-card">
        <div className="form-row cols-2" style={{ maxWidth: 560 }}>
          <div className="field">
            <label htmlFor="from">From</label>
            <input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="to">To</label>
            <input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>

        <div className="cta-pair" style={{ marginTop: 24 }}>
          <button className="raised" onClick={() => void issue()} disabled={issuing} aria-disabled={issuing}>
            <span className="raised-face">{issuing ? "Signing…" : "Issue credential"}</span>
          </button>
        </div>
      </div>

      <div className="stats">
        <StatTile
          label="Total earned"
          value={latest ? formatCkbDecimal(latest.total) : "—"}
          unit={latest?.currency ?? "CKB"}
        />
        <StatTile label="Payments" value={latest ? String(latest.count) : "—"} />
        <StatTile label="Credentials issued" value={credentials ? String(credentials.length) : "—"} />
      </div>

      <div>
        <section className="section-head" style={{ marginBottom: 20 }}>
          <span className="kicker">Credentials</span>
        </section>

        {!credentials ? (
          <p className="field-hint">Loading…</p>
        ) : credentials.length === 0 ? (
          <EmptyState
            icon={CredentialIcon}
            title="Nothing to prove yet."
            body="A credential signs over real settled payments. Issue one once at least one milestone has released — Serio never invents a total."
          />
        ) : (
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Issued</th>
                  <th>Total</th>
                  <th>Payments</th>
                  <th>Proof</th>
                </tr>
              </thead>
              <tbody>
                {credentials.map((credential) => (
                  <tr key={credential.id}>
                    <td className="num">{new Date(credential.createdAt).toLocaleDateString()}</td>
                    <td className="num">
                      {formatCkbDecimal(credential.total)} {credential.currency}
                    </td>
                    <td className="num">{credential.count}</td>
                    <td>
                      <Link href={`/verify/${credential.id}`}>Open public proof</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
