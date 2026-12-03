import Link from "next/link";

export default function Hero() {
  return (
    <section className="shell hero" aria-label="Serio">
      <h1 className="hero-title">
        <span>Escrow that</span>
        <span>can&apos;t be frozen.</span>
      </h1>
      <p className="lede">Locked before work. Released on approval.</p>
      <div className="cta-pair">
        <Link href="/start" className="raised">
          <span className="raised-face">Start a deal</span>
        </Link>
        <a href="#how" className="raised secondary">
          <span className="raised-face">See how</span>
        </a>
      </div>
    </section>
  );
}
