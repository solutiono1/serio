const ROWS = [
  ["Who holds it", "Their balance sheet", "The protocol"],
  ["Payout", "7–30 days", "Under 2 seconds"],
  ["Can freeze you", "Yes", "No — a timeout returns it"],
  ["Your track record", "Dies with the account", "Yours to take"],
] as const;

export default function Compare() {
  return (
    <section className="section" aria-label="Same job, different custody">
      <div className="shell">
        <h2 className="display rise" style={{ marginBottom: 44 }}>
          Same job. Different custody.
        </h2>
        <table className="compare-table">
          <thead>
            <tr>
              <th />
              <th>Platforms</th>
              <th className="is-serio">Serio</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, them, us]) => (
              <tr key={label} className="rise">
                <th scope="row">{label}</th>
                <td>{them}</td>
                <td className="is-serio">{us}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
