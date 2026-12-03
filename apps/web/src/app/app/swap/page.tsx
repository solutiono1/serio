"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorNote, PendingNote } from "@/components/ui/ErrorNote";
import { api, type FxQuote, type FxSwap } from "@/lib/api";
import { formatCkb, toShannons } from "@/lib/money";
import { useSession } from "@/lib/useSession";

const ASSETS = ["CKB", "RUSD"] as const;

export default function Swap() {
  const { session, ready } = useSession();
  const [maker, setMaker] = useState("");
  const [fromAsset, setFromAsset] = useState<"CKB" | "RUSD">("CKB");
  const [toAsset, setToAsset] = useState<"CKB" | "RUSD">("RUSD");
  const [amount, setAmount] = useState("10");
  const [quote, setQuote] = useState<FxQuote | null>(null);
  const [swap, setSwap] = useState<FxSwap | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const refresh = useCallback(async () => {
    if (!session || !swap) return;
    try {
      setSwap(await api.getFxSwap(session.token, swap.id));
    } catch {
      // keep the last known state; a transient poll failure is not fatal
    }
  }, [session, swap]);

  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    if (!swap || !["open", "settling"].includes(swap.state)) return;
    timer.current = setInterval(() => void refresh(), 2500);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [swap, refresh]);

  async function getQuote() {
    if (!session) return;
    setError(null);
    setQuote(null);
    setSwap(null);
    setBusy(true);
    try {
      setQuote(
        await api.createFxQuote(session.token, {
          makerHandle: maker.trim().toLowerCase(),
          fromAsset,
          toAsset,
          fromAmount: toShannons(amount),
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not quote that swap.");
    } finally {
      setBusy(false);
    }
  }

  async function createSwap() {
    if (!session || !quote) return;
    setError(null);
    setBusy(true);
    try {
      setSwap(await api.createFxSwap(session.token, quote.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the swap.");
    } finally {
      setBusy(false);
    }
  }

  async function fund() {
    if (!session || !swap) return;
    setError(null);
    setBusy(true);
    try {
      const result = await api.fundFxSwap(session.token, swap.id);
      setSwap(result.swap);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not fund your leg.");
    } finally {
      setBusy(false);
    }
  }

  async function settle() {
    if (!session || !swap) return;
    setError(null);
    setBusy(true);
    try {
      setSwap(await api.settleFxSwap(session.token, swap.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not settle the swap.");
    } finally {
      setBusy(false);
    }
  }

  if (!ready || !session) return null;

  const role = swap
    ? swap.makerId === session.user.id
      ? "maker"
      : swap.takerId === session.user.id
        ? "taker"
        : "observer"
    : null;

  return (
    <>
      <div className="app-head">
        <h1>Swap assets</h1>
      </div>

      <PendingNote>
        One preimage settles both legs. Each side funds the invoice it owes; neither leg can be taken
        alone. The RUSD leg needs RUSD liquidity in the channel to settle.
      </PendingNote>

      {error ? (
        <div style={{ marginTop: 20 }}>
          <ErrorNote>{error}</ErrorNote>
        </div>
      ) : null}

      <div className="deal-room-grid" style={{ marginTop: 24 }}>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="maker">Counterparty handle</label>
            <input
              id="maker"
              value={maker}
              onChange={(e) => setMaker(e.target.value)}
              placeholder="maya"
            />
            <span className="field-hint">They fund the other leg from their own node.</span>
          </div>

          <div className="form-row cols-2">
            <div className="field">
              <label htmlFor="from">You pay</label>
              <select
                id="from"
                value={fromAsset}
                onChange={(e) => setFromAsset(e.target.value as "CKB" | "RUSD")}
              >
                {ASSETS.map((asset) => (
                  <option key={asset} value={asset}>
                    {asset}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="to">You receive</label>
              <select
                id="to"
                value={toAsset}
                onChange={(e) => setToAsset(e.target.value as "CKB" | "RUSD")}
              >
                {ASSETS.map((asset) => (
                  <option key={asset} value={asset}>
                    {asset}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="swap-amount">Amount ({fromAsset})</label>
            <input
              id="swap-amount"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="10"
            />
          </div>

          <div className="cta-pair">
            <button
              className="raised"
              onClick={() => void getQuote()}
              disabled={busy || !maker.trim()}
              aria-disabled={busy || !maker.trim()}
            >
              <span className="raised-face">{busy ? "Working…" : "Get quote"}</span>
            </button>
            {quote ? (
              <button className="raised secondary" onClick={() => void createSwap()} disabled={busy}>
                <span className="raised-face">Create swap</span>
              </button>
            ) : null}
          </div>
        </div>

        <aside className="receipt">
          <div className="receipt-top">
            <span>{swap ? "Swap" : "Quote"}</span>
            <span>{swap ? swap.state : quote ? "60s" : "—"}</span>
          </div>
          <div className="receipt-amount">
            {swap
              ? `${formatCkb(swap.toAmount)} ${swap.toAsset}`
              : quote
                ? `${formatCkb(quote.toAmount)} ${quote.toAsset}`
                : "—"}
          </div>
          <div className="receipt-unit">
            {quote
              ? `for ${formatCkb(quote.fromAmount)} ${quote.fromAsset} · ${quote.rate} ${quote.toAsset}/${quote.fromAsset}`
              : "quote a swap"}
          </div>
          <div className="receipt-rows">
            <div>
              <dt>Your side</dt>
              <dd>{role ?? "—"}</dd>
            </div>
            <div>
              <dt>Payment hash</dt>
              <dd className="mono">
                {swap ? `${swap.paymentHash.slice(0, 10)}…` : "—"}
              </dd>
            </div>
            <div>
              <dt>Settlement</dt>
              <dd>one preimage, both legs</dd>
            </div>
          </div>

          {swap ? (
            <div className="cta-pair" style={{ marginTop: 16 }}>
              {swap.state === "open" ? (
                <button className="raised small" onClick={() => void fund()} disabled={busy}>
                  <span className="raised-face">Fund my leg</span>
                </button>
              ) : null}
              {swap.state !== "settled" ? (
                <button className="raised secondary small" onClick={() => void settle()} disabled={busy}>
                  <span className="raised-face">Settle</span>
                </button>
              ) : null}
            </div>
          ) : null}

          <p style={{ fontSize: 13, color: "var(--muted)" }}>
            Settlement only succeeds once both hold invoices are funded. Until then the preimage
            stays sealed in the API.
          </p>
        </aside>
      </div>

      {swap ? (
        <div style={{ marginTop: 32 }}>
          <span className="kicker">Invoices</span>
          <div className="ledger-table-wrap" style={{ marginTop: 12 }}>
            <table className="ledger-table">
              <tbody>
                <tr>
                  <td>Maker receives {swap.fromAsset}</td>
                  <td className="mono" style={{ wordBreak: "break-all" }}>
                    {swap.makerInvoice}
                  </td>
                </tr>
                <tr>
                  <td>Taker receives {swap.toAsset}</td>
                  <td className="mono" style={{ wordBreak: "break-all" }}>
                    {swap.takerInvoice}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </>
  );
}
