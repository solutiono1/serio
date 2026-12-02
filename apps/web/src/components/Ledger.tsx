const ROWS = [
  { id: "SR-1042", amount: "1,200.00", state: "Paid", time: "0.8s" },
  { id: "SR-1041", amount: "480.00", state: "Paid", time: "0.7s" },
  { id: "SR-1040", amount: "2,000.00", state: "Locked", time: "—" },
  { id: "SR-1039", amount: "320.00", state: "Paid", time: "0.9s" },
  { id: "SR-1038", amount: "900.00", state: "Locked", time: "—" },
  { id: "SR-1037", amount: "150.00", state: "Paid", time: "0.6s" },
];

function Stat({
  value,
  decimals = 0,
  suffix,
  label,
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  label: string;
}) {
  return (
    <div className="stat">
      <span className="stat-value">
        {value.toLocaleString("en-US", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })}
        {suffix}
      </span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

export default function Ledger() {
  return (
    <section id="ledger" className="ledger section" aria-label="Ledger">
      <div className="section-head">
        <p className="kicker">Evidence</p>
        <h2 className="display">The ledger doesn&apos;t lie.</h2>
      </div>

      <div className="ledger-grid">
        <div className="ledger-table-wrap">
          <div className="ledger-cap">
            <span>Sample ledger</span>
            <span>Testnet</span>
          </div>
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Deal</th>
                <th>Amount</th>
                <th>State</th>
                <th>Release</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.id}>
                  <td>{row.id}</td>
                  <td className="num">{row.amount}</td>
                  <td>
                    <span className="row-state" data-state={row.state.toLowerCase()}>
                      {row.state}
                    </span>
                  </td>
                  <td className="num">{row.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <aside className="receipt" aria-label="Sample receipt">
          <div className="receipt-top">
            <span>Receipt</span>
            <span>SR-1042</span>
          </div>
          <div className="receipt-amount">1,200.00</div>
          <div className="receipt-unit">USDT</div>
          <dl className="receipt-rows">
            <div>
              <dt>Milestone</dt>
              <dd>01 / 03</dd>
            </div>
            <div>
              <dt>Paid</dt>
              <dd>0.8s</dd>
            </div>
            <div>
              <dt>Fee</dt>
              <dd>0.0003</dd>
            </div>
            <div>
              <dt>Signature</dt>
              <dd>0x8f3a…c21e</dd>
            </div>
          </dl>
          <div className="receipt-foot">
            <span className="stamp" data-on aria-hidden="true">
              <span />
            </span>
            <span>Verified on Fiber</span>
          </div>
        </aside>
      </div>

      <div className="stats">
        <Stat value={212} label="Payments" />
        <Stat value={0.8} decimals={1} suffix="s" label="Median release" />
        <Stat value={0.0003} decimals={4} label="Fee" />
        <Stat value={2} label="On-chain txs" />
      </div>
    </section>
  );
}
