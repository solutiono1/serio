import Link from "next/link";

export default function AppHome() {
  return (
    <main className="shell page">
      <Link href="/" className="back">
        ← serio
      </Link>
      <h1>Your deals</h1>
      <p className="lede">No deals yet. Fund one to see the lock.</p>
      <div className="cta-pair">
        <Link href="/start" className="raised">
          Start a deal
        </Link>
      </div>
    </main>
  );
}
