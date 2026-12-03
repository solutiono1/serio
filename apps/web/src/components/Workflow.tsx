const CARDS = [
  {
    eyebrow: "Client",
    label: "Lock",
    color: "#b9f27c",
    title: "Client locks the budget",
    desc: "Held in the channel. Not in our account.",
  },
  {
    eyebrow: "Worker",
    label: "Watch",
    color: "#f7f0e2",
    title: "Worker sees it locked",
    desc: "Before a single hour goes in.",
  },
  {
    eyebrow: "Settlement",
    label: "Pay",
    color: "#dce8ff",
    title: "Approval pays instantly",
    desc: "Under two seconds, to their own wallet.",
  },
] as const;

export default function Workflow() {
  return (
    <section className="section workflow-section" id="how" aria-label="How it works">
      <div className="shell">
        <span className="kicker rise" style={{ marginBottom: 32 }}>
          How it works
        </span>
        <div className="workflow-cards">
          {CARDS.map((card) => (
            <div className="workflow-card rise" key={card.eyebrow}>
              <div className="workflow-card-art">
                <div
                  className="workflow-card-block"
                  style={{ background: card.color }}
                >
                  <span className="workflow-card-label">{card.label}</span>
                </div>
              </div>
              <div className="workflow-card-body">
                <span className="workflow-card-eyebrow">{card.eyebrow}</span>
                <h3 className="workflow-card-title">{card.title}</h3>
                <p className="workflow-card-desc">{card.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
