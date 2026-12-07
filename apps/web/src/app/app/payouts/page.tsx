"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ErrorNote, PendingNote } from "@/components/ui/ErrorNote";
import { api, type Corridor, type Payout, type PayoutQuote } from "@/lib/api";
import { formatCkb, toShannons } from "@/lib/money";
import { useSession } from "@/lib/useSession";

export default function Payouts() {
  const { session, ready } = useSession();
  const [corridors, setCorridors] = useState<Corridor[]>([]);
  const [payouts, setPayouts] = useState<Payout[] | null>(null);
  const [corridor, setCorridor] = useState("PH");
  const [amount, setAmount] = useState("10");
  const [method, setMethod] = useState("bank");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [quote, setQuote] = useState<PayoutQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const active = useMemo(
    () => corridors.find((entry) => entry.code === corridor) ?? null,
    [corridors, corridor]
  );

  const load = useCallback(async () => {
    if (!session) return;
    setError(null);
    try {
      const [routes, rows] = await Promise.all([api.listCorridors(), api.listPayouts(session.token)]);
      setCorridors(routes);
      setPayouts(rows);
      if (routes[0]) {
        setCorridor((current) => (routes.some((r) => r.code === current) ? current : routes[0].code));
        setMethod((current) =>
          routes[0].methods.includes(current) ? current : routes[0].methods[0]
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load payouts.");
    }
  }, [session]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (active && !active.methods.includes(method)) setMethod(active.methods[0]);
  }, [active, method]);

  // Quote as the amount or corridor changes, so the receipt is never blank.
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const handle = setTimeout(async () => {
      try {
        const shannons = toShannons(amount);
        const fresh = await api.quotePayout({ corridor, amountCkb: shannons });
        if (!cancelled) setQuote(fresh);
      } catch {
        if (!cancelled) setQuote(null);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [active, corridor, amount]);

  async function getQuote() {
    setError(null);
    setQuote(null);
    try {
      const shannons = toShannons(amount);
      setQuote(await api.quotePayout({ corridor, amountCkb: shannons }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not quote that amount.");
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!session) return;
    setError(null);
    setBusy(true);
    try {
      const shannons = toShannons(amount);
      const created = await api.createPayout(session.token, {
        corridor,
        amountCkb: shannons,
        accountName,
        accountNumber,
        method,
      });
      setQuote(created.quote);
      setPayouts((rows) => [created.payout, ...(rows ?? [])]);
      setAccountName("");
      setAccountNumber("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the payout.");
    } finally {
      setBusy(false);
    }
  }

  if (!ready || !session) return null;

  return (
    <>
      <div className="app-head">
        <h1>Cash out</h1>
      </div>

      <PendingNote id="payouts-sandbox" dismissible>
        Sandbox corridor. Quotes are indicative and no licensed payout partner is connected in this
        build — the adapter boundary is where one plugs in.
      </PendingNote>

      {error ? <ErrorNote onRetry={() => void load()}>{error}</ErrorNote> : null}

      <div className="deal-room-grid">
        <form onSubmit={submit} className="form-grid">
          <div className="field">
            <label htmlFor="corridor">Corridor</label>
            <select id="corridor" value={corridor} onChange={(e) => setCorridor(e.target.value)}>
              {corridors.map((entry) => (
                <option key={entry.code} value={entry.code}>
                  {entry.country} · {entry.currency}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row cols-2">
            <div className="field">
              <label htmlFor="amount">Amount (CKB)</label>
              <input
                id="amount"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                onBlur={() => void getQuote()}
                placeholder="10"
              />
            </div>
            <div className="field">
              <label htmlFor="method">Payout to</label>
              <select id="method" value={method} onChange={(e) => setMethod(e.target.value)}>
                {(active?.methods ?? ["bank"]).map((entry) => (
                  <option key={entry} value={entry}>
                    {entry === "ewallet" ? "E-wallet" : "Bank account"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="account-name">Account name</label>
            <input
              id="account-name"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              placeholder="Maya Santos"
            />
          </div>

          <div className="field">
            <label htmlFor="account-number">Account number</label>
            <input
              id="account-number"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="001234567890"
            />
          </div>

          <div className="cta-pair">
            <button type="submit" className="raised" disabled={busy} aria-disabled={busy}>
              <span className="raised-face">{busy ? "Submitting…" : "Send payout"}</span>
            </button>
          </div>
        </form>

        <aside className="receipt">
          <div className="receipt-top">
            <span>You receive</span>
            <span>{quote?.currency ?? active?.currency ?? "—"}</span>
          </div>
          <div className="receipt-amount">
            {quote ? formatCkb(quote.localAmount) : "—"}
          </div>
          <div className="receipt-unit">
            {quote ? `at ${quote.rate} ${quote.currency}/CKB · ~${quote.etaMinutes} min` : "quote an amount"}
          </div>
          <div className="receipt-rows">
            <div>
              <dt>Amount</dt>
              <dd>{quote ? `${formatCkb(quote.amountCkb)} CKB` : "—"}</dd>
            </div>
            <div>
              <dt>Fee</dt>
              <dd>{quote ? `${formatCkb(quote.feeCkb)} CKB (${(quote.feeBps / 100).toFixed(2)}%)` : "—"}</dd>
            </div>
            <div>
              <dt>Net</dt>
              <dd>{quote ? `${formatCkb(quote.netCkb)} CKB` : "—"}</dd>
            </div>
            <div>
              <dt>Adapter</dt>
              <dd>{quote?.partner ?? active?.partner ?? "sandbox"}</dd>
            </div>
          </div>
          <p style={{ fontSize: 13, color: "var(--muted)" }}>
            A payout is queued for the corridor adapter. Nothing leaves the escrow until a partner
            confirms; the reference below is a sandbox reference.
          </p>
        </aside>
      </div>

      <div>
        <section className="section-head" style={{ marginBottom: 20 }}>
          <span className="kicker">Payouts</span>
        </section>

        {!payouts ? (
          <p className="field-hint">Loading…</p>
        ) : payouts.length === 0 ? (
          <p className="field-hint">No payouts yet.</p>
        ) : (
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Corridor</th>
                  <th>Amount</th>
                  <th>Local</th>
                  <th>State</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((payout) => (
                  <tr key={payout.id}>
                    <td className="mono">{payout.reference}</td>
                    <td>{payout.corridor}</td>
                    <td className="num">{formatCkb(payout.amountCkb)} CKB</td>
                    <td className="num">
                      {formatCkb(payout.localAmount)} {payout.localCurrency}
                    </td>
                    <td style={{ textTransform: "capitalize" }}>{payout.state.replace(/_/g, " ")}</td>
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
