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
              <h4>Docs</h4>
              <a href="https://github.com/solution/serio#readme" target="_blank" rel="noreferrer">
                README
              </a>
              <a href="https://github.com/solution/serio/blob/main/internal/api.md" target="_blank" rel="noreferrer">
                API reference
              </a>
              <a href="https://github.com/solution/serio/blob/main/docs/ARCHITECTURE.md" target="_blank" rel="noreferrer">
                Architecture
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
          <svg className="footer-mark" width="1em" height="1em" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="15" y="10" width="70" height="13" fill="currentColor"/>
            <rect x="15" y="23" width="13" height="31" fill="currentColor"/>
            <rect x="72" y="46" width="13" height="31" fill="currentColor"/>
            <rect x="15" y="77" width="70" height="13" fill="currentColor"/>
          </svg>
          serio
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
