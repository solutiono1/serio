"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;

    const update = () => {
      raf = 0;
      const y = window.scrollY;
      setScrolled(y > 8);
      if (y > 240 && y > last + 6) setHidden(true);
      if (y < last - 8) setHidden(false);
      last = y;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, y / max) : 0);
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <header
      className={`masthead${scrolled ? " is-scrolled" : ""}${hidden ? " is-hidden" : ""}`}
    >
      <div className="nav">
        <Link href="/" className="brand" aria-label="Serio home">
          <span className="brand-mark" aria-hidden="true" />
          serio
        </Link>

        <nav className="nav-links" aria-label="Primary">
          <a href="#how">How it works</a>
          <a href="#ledger">Evidence</a>
          <Link href="/start" className="raised small">
            <span className="raised-face">Start a deal</span>
          </Link>
        </nav>
      </div>
      <div className="scroll-line" style={{ transform: `scaleX(${progress})` }} />
    </header>
  );
}
