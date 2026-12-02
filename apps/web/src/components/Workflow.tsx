"use client";

import { useEffect, useRef, useState } from "react";

const STAGES = [
  {
    n: "01",
    name: "Lock",
    copy: "Held in the protocol.",
    state: "LOCKED",
    meta: ["Vault", "channel 8f2a"],
    receipt: "Funds committed",
  },
  {
    n: "02",
    name: "Deliver",
    copy: "The worker sees the lock first.",
    state: "DELIVERED",
    meta: ["Milestone 01", "1 file"],
    receipt: "Work submitted",
  },
  {
    n: "03",
    name: "Release",
    copy: "Paid the second it's approved.",
    state: "PAID",
    meta: ["Fee", "0.0003"],
    receipt: "Paid to worker",
  },
] as const;

export default function Workflow() {
  const ref = useRef<HTMLElement>(null);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = total <= 0 ? 1 : Math.min(1, Math.max(0, -r.top / total));
      el.style.setProperty("--p", p.toFixed(4));
      setStage(p < 0.34 ? 0 : p < 0.67 ? 1 : 2);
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

  const s = STAGES[stage];

  return (
    <section id="how" className="workflow" ref={ref} aria-label="How it works">
      <div className="workflow-sticky">
        <div className="section-head">
          <p className="kicker">How it works</p>
          <h2 className="display">Three steps. No custody.</h2>
        </div>

        <div className="workflow-grid">
          <ol className="flow">
            {STAGES.map((item, i) => (
              <li
                key={item.name}
                className={i === stage ? "is-active" : undefined}
                role="button"
                tabIndex={0}
                aria-current={i === stage ? "step" : undefined}
                onClick={() => setStage(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setStage(i);
                  }
                }}
              >
                <span className="flow-n">{item.n}</span>
                <div>
                  <h3>{item.name}</h3>
                  <p>{item.copy}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="deal-wrap">
            <div className="deal-card" data-state={stage}>
              <div className="deal-top">
                <span>Serio / Deal SR-1042</span>
                <span className="deal-state" data-state={stage}>
                  {s.state}
                </span>
              </div>

              <div className="deal-amount" key={`amount-${stage}`}>
                1,200.00 <span>USDT</span>
              </div>

              <dl className="deal-rows">
                <div>
                  <dt>Milestone</dt>
                  <dd>01</dd>
                </div>
                <div>
                  <dt>{s.meta[0]}</dt>
                  <dd>{s.meta[1]}</dd>
                </div>
                <div>
                  <dt>Release</dt>
                  <dd>{stage === 2 ? "0.8s" : "—"}</dd>
                </div>
              </dl>

              <div className="deal-foot">
                <span className="stamp" data-on={stage === 2} aria-hidden="true">
                  <span />
                </span>
                <span>{s.receipt}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
