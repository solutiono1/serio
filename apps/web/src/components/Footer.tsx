export default function Footer() {
  return (
    <footer className="footer" id="top">
      <div className="shell">
        <div className="footer-top">
          <div className="footer-cols">
            <div className="footer-col">
              <h4>Product</h4>
              <a href="/start">Start a deal</a>
              <a href="#how">How it works</a>
              <a href="#ledger">Evidence</a>
            </div>
            <div className="footer-col">
              <h4>Network</h4>
              <a href="https://www.fiber.world" target="_blank" rel="noreferrer">
                Fiber
              </a>
              <a
                href="https://explorer.nervos.org/aggron"
                target="_blank"
                rel="noreferrer"
              >
                Explorer
              </a>
              <a href="https://faucet.nervos.org" target="_blank" rel="noreferrer">
                Faucet
              </a>
            </div>
            <div className="footer-col">
              <h4>Contact</h4>
              <a href="mailto:hello@serio.money">hello@serio.money</a>
              <a href="https://t.me/+FpFa74ubID4xNzg0" target="_blank" rel="noreferrer">
                Telegram
              </a>
            </div>
          </div>
        </div>

        <div className="footer-word" aria-hidden="true">
          <span className="footer-mark" />
          serio
        </div>

        <div className="footer-live">
          <span>
            <span className="dot" data-live /> Testnet
          </span>
          <span>Fiber v0.10.1</span>
          <span>CKB</span>
          <span>3 nodes</span>
        </div>

        <div className="footer-bottom">
          <span>© 2026 Serio</span>
          <span>Non-custodial · Off-ramp via licensed partners</span>
          <a href="#top">Top ↑</a>
        </div>
      </div>
    </footer>
  );
}
