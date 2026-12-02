"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Scene, { type Stage } from "./Scene";

const STAGES = [
  { n: "01", label: "Lock" },
  { n: "02", label: "Deliver" },
  { n: "03", label: "Release" },
] as const;

export default function Hero() {  const [stage, setStage] = useState<Stage>(0);
  const touched = useRef(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStage(2);
      return;
    }
    const t1 = window.setTimeout(() => {
      if (!touched.current) setStage(1);
    }, 1100);
    const t2 = window.setTimeout(() => {
      if (!touched.current) setStage(2);
    }, 2200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const pick = (next: Stage) => {
    touched.current = true;
    setStage(next);
  };

  return (
    <section className="hero" aria-label="Serio">
      <div className="hero-copy">
        <h1 className="hero-title">
          <span>Escrow that</span>
          <span>can&apos;t be frozen.</span>
        </h1>
        <p className="lede">Locked before work. Released on approval.</p>
        <div className="cta-pair">
          <Link href="/start" className="raised">
            Start a deal
          </Link>
          <a href="#ledger" className="raised secondary">
            See the ledger
          </a>
        </div>
      </div>

      <div className="hero-visual">
        <div className="scene-frame">
          <Scene stage={stage} />
          <div className="scene-corner">
            <span className="dot" data-live={stage === 2} />
            {stage === 2 ? "settled" : "testnet"}
          </div>
        </div>

        <div className="stage-strip" role="tablist" aria-label="Deal stage">
          {STAGES.map((s, i) => (
            <button
              key={s.label}
              role="tab"
              aria-selected={stage === i}
              className={stage === i ? "is-active" : undefined}
              onClick={() => pick(i as Stage)}
            >
              <span className="stage-n">{s.n}</span>
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
