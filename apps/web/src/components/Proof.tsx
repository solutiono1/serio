/** Figures from the P0 spike (internal/spike-p0.md). Static, never counted up — decision D21. */

const FIGURES = [
  { value: "126", unit: "ms", label: "Median settle" },
  { value: "100", unit: "/100", label: "Escrows settled" },
  { value: "284", unit: "ms", label: "Refund, exact balance" },
  { value: "0.1", unit: "%", label: "Routing fee" },
] as const;

export default function Proof() {
  return (
    <section className="section proof" id="proof" aria-label="Measured on testnet">
      <div className="shell">
        <span className="kicker rise" style={{ marginBottom: 44 }}>
          Measured on testnet
        </span>
        <div className="proof-grid">
          {FIGURES.map((figure) => (
            <div className="proof-item rise" key={figure.label}>
              <div className="proof-value">
                {figure.value}
                <small>{figure.unit}</small>
              </div>
              <div className="stat-label">{figure.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
