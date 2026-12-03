export default function Statement() {
  return (
    <section className="statement" aria-label="What Serio is">
      <div className="statement-panel">
        <div className="statement-inner">
          <h2 className="statement-line">
            The platform coordinates. It never holds the money.
          </h2>
        </div>

        {/* Screen mockup — video drops here after recording */}
        <div className="statement-mockup shell">
          <div className="screen-mockup">
            <div className="screen-chrome">
              <div className="screen-dots">
                <span className="screen-dot" style={{ background: "#ff5f57" }} />
                <span className="screen-dot" style={{ background: "#febc2e" }} />
                <span className="screen-dot" style={{ background: "#28c840" }} />
              </div>
              <div className="screen-url">serio.iamsolution.dev/app/deal</div>
            </div>
            <div className="screen-body">
              <div className="screen-placeholder">
                <span className="screen-placeholder-label">LIVE DEMO</span>
                <p>Video drops here</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
