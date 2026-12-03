/**
 * The shape of the record, drawn from the P0 spike's measured runs (internal/spike-p0.md).
 * Not a live feed — the real activity list lives in /app, bound to the API.
 */

const ROWS = [
  { at: "14:22", what: "Milestone released", amount: "+800.00", tone: "paid", ms: "0.9s" },
  { at: "11:04", what: "Budget locked", amount: "800.00", tone: "locked", ms: "181ms" },
  { at: "09:38", what: "Rejected, returned", amount: "400.00", tone: "refunded", ms: "284ms" },
  { at: "Dec 01", what: "Income credential issued", amount: "212 payments", tone: "muted", ms: "signed" },
] as const;

export default function Ledger() {
  return (
    <section className="section" id="ledger" aria-label="Every payment, on the record">
      <div className="shell">
        <span className="kicker rise" style={{ marginBottom: 36 }}>
          Every payment, on the record
        </span>
        <div className="ledger-rows">
          {ROWS.map((row) => (
            <div className="ledger-row rise" key={row.at}>
              <span className="ledger-at">{row.at}</span>
              <span className="ledger-what">{row.what}</span>
              <span className="ledger-amount" data-tone={row.tone}>
                {row.amount}
              </span>
              <span className="ledger-ms">{row.ms}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
