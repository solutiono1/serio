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
            <span className="raised-face">Start a deal</span>
          </Link>
          <a href="#ledger" className="raised secondary">
            <span className="raised-face">See the ledger</span>
          </a>
        </div>
      </div>
    </section>
  );
}
