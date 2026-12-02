"use client";

import { useEffect, useRef, type CSSProperties } from "react";

const L1 = "The platform shouldn't hold the money.".split(" ");
const L2 = "It should hold the receipt.".split(" ");
const TOTAL = L1.length + L2.length;

function Words({ words, offset }: { words: string[]; offset: number }) {
  return (
    <>
      {words.map((word, i) => {
        const idx = offset + i;
        return (
          <span
            key={`${word}-${idx}`}
            className="w"
            style={
              {
                "--i": (idx / Math.max(1, TOTAL - 1)) * 0.9,
              } as CSSProperties
            }
          >
            {word}{" "}
          </span>
        );
      })}
    </>
  );
}

export default function Statement() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--p", "1");
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = total <= 0 ? 1 : Math.min(1, Math.max(0, -r.top / total));
      el.style.setProperty("--p", p.toFixed(4));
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
    <section className="statement" ref={ref} aria-label="Principle">
      <div className="statement-inner">
        <div className="statement-copy">
          <p className="kicker">Principle / 01</p>
          <p className="statement-line">
            <Words words={L1} offset={0} />
          </p>
          <p className="statement-line">
            <Words words={L2} offset={L1.length} />
          </p>
        </div>
        <div className="statement-rule" aria-hidden="true">
          <span />
        </div>
      </div>
    </section>
  );
}
