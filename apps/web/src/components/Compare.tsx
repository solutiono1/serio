export default function Compare() {
  return (
    <section className="compare section" aria-label="Comparison">
      <div className="section-head">
        <p className="kicker">Compared</p>
        <h2 className="display">Custody, compared.</h2>
      </div>

      <table className="compare-table">
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">Criterion</span>
            </th>
            <th scope="col">Platform escrow</th>
            <th scope="col">Serio</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Holds the funds</th>
            <td>The platform</td>
            <td className="is-serio">The protocol</td>
          </tr>
          <tr>
            <th scope="row">Release</th>
            <td>Net-30</td>
            <td className="is-serio">0.8s</td>
          </tr>
          <tr>
            <th scope="row">Proof</th>
            <td>A payslip</td>
            <td className="is-serio">A signed receipt</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
