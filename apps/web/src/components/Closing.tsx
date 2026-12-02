import Link from "next/link";

export default function Closing() {
  return (
    <section className="closing" aria-label="Get started">
      <div className="closing-inner">
        <span className="stamp stamp-lg" data-on aria-hidden="true">
          <span />
        </span>
        <h2 className="closing-title">Get paid on delivery.</h2>
        <p className="sub">No wallet needed to look around.</p>
        <div className="cta-pair">
          <Link href="/start" className="raised">
            Start a deal
          </Link>
          <a href="#ledger" className="raised secondary">
            See the ledger
          </a>
        </div>
      </div>
    </section>
  );
}
