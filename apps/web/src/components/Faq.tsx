const QUESTIONS = [
  {
    q: "Can Serio take my money?",
    a: "No. Funds sit in a Fiber channel, not our account. We hold a sealed preimage and can only reveal it on a signed approval — and a timeout returns the money without us.",
  },
  {
    q: "So it's trustless?",
    a: "No, and we won't say it is. We're a coordinator: we can delay a release, we just can't spend or freeze. Trust-minimised is the honest word.",
  },
  {
    q: "Do I need a wallet?",
    a: "No. A passkey on your device is enough. Bring JoyID if you'd rather.",
  },
  {
    q: "What if the client just disappears?",
    a: "Funded work has a deadline. Past it, the escrow resolves on the rule you both agreed, not on whoever shouts loudest.",
  },
  {
    q: "Can I get it as local currency?",
    a: "Not yet. Off-ramp needs a licensed partner, and it's mocked in the demo — labelled as such, because pretending otherwise would be the whole problem.",
  },
  {
    q: "Is this real money today?",
    a: "Testnet only. Real payments, real settlement, no real funds.",
  },
] as const;

export default function Faq() {
  return (
    <section className="section" id="faq" aria-label="Questions">
      <div className="shell">
        <h2 className="display rise" style={{ marginBottom: 40 }}>
          Questions.
        </h2>
        <div className="faq-list">
          {QUESTIONS.map((item) => (
            <details key={item.q}>
              <summary>
                {item.q}
                <span className="faq-mark" aria-hidden="true" />
              </summary>
              <p className="faq-answer">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
