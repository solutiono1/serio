const STEPS = [
  { n: "01", title: "Client locks the budget", note: "Held in the channel. Not in our account." },
  { n: "02", title: "Worker sees it locked", note: "Before a single hour goes in." },
  { n: "03", title: "Approval pays instantly", note: "Under two seconds, to their own wallet." },
] as const;

export default function Workflow() {
  return (
    <section className="section" id="how" aria-label="How it works">
      <div className="shell">
        <span className="kicker rise" style={{ marginBottom: 40 }}>
          How it works
        </span>
        <ol className="flow-rows">
          {STEPS.map((step) => (
            <li className="flow-row rise" key={step.n}>
              <span className="flow-n">{step.n}</span>
              <h3>{step.title}</h3>
              <p>{step.note}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
