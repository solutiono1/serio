import Link from "next/link";
import Scene from "@/components/Scene";

export default function Home() {
  return (
    <>
      <header className="masthead">
        <div className="nav">
          <Link href="/" className="brand" aria-label="Serio home">
            <span className="brand-mark" aria-hidden="true" />
            serio
          </Link>
          <nav className="nav-links" aria-label="Primary">
            <Link href="/start" className="raised small">
              Start a deal
            </Link>
          </nav>
        </div>
      </header>

      <main className="shell">
        <section className="hero">
          <div className="hero-copy">
            <h1>
              Escrow that
              <br />
              can&apos;t be frozen.
            </h1>
            <p className="lede">Locked before work. Released on approval.</p>
            <div className="cta-pair">
              <Link href="/start" className="raised">
                Start a deal
              </Link>
              <a href="#how" className="raised secondary">
                How it works
              </a>
            </div>
          </div>

          <div className="hero-scene">
            <Scene />
          </div>
        </section>

        <section id="how" className="steps" aria-label="How it works">
          <article className="step">
            <span className="step-n">01</span>
            <h2>Lock the budget.</h2>
            <p>Held in the protocol.</p>
          </article>
          <article className="step">
            <span className="step-n">02</span>
            <h2>Deliver the work.</h2>
            <p>The worker sees the lock first.</p>
          </article>
          <article className="step">
            <span className="step-n">03</span>
            <h2>Get paid.</h2>
            <p>Instant. Self-custodial.</p>
          </article>
        </section>

        <section className="proof" aria-label="Network proof">
          <span>212 payments</span>
          <span>0.8s median</span>
          <span>0.0003 fee</span>
          <span>2 on-chain txs</span>
        </section>
      </main>

      <footer className="shell footer">
        <span>Testnet demo</span>
        <span>Non-custodial</span>
        <span>Off-ramp via licensed partners</span>
      </footer>
    </>
  );
}
