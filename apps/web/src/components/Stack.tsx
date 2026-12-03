"use client";

import { useEffect, useRef, useState } from "react";
import Scene, { type Stage } from "./Scene";

/**
 * The ledger scene, wrapped by what Serio is built on. Each tile is the raised cube at tile
 * scale (design.md §3) — 12px travel instead of the button's 5px.
 *
 * Wordmarks, not logos: we don't ship approximated brand marks (design-system README,
 * "Assets copied, never approximated"). Drop real SVGs in and these become real logos.
 */

const TILES = [
  { name: "Fiber", area: "5 / 7", row: 1, surface: "#d5f6d7", base: "#6fae8c", side: "#aadcc0", weight: 500 },
  { name: "CKB", area: "5 / 6", row: 2, surface: "#ffffff", base: "#dce1da", side: "#f0f3ee", weight: 500 },
  { name: "JoyID", area: "6 / 7", row: 2, surface: "#f3dfb8", base: "#d1a25a", side: "#e6cb98", weight: 400 },
  { name: "Next.js", area: "1 / 3", row: 3, surface: "#f0f3ee", base: "#c8cfc6", side: "#dce1da", weight: 500 },
  { name: "Hono", area: "3 / 5", row: 3, surface: "#ffffff", base: "#dce1da", side: "#f0f3ee", weight: 400 },
  { name: "Postgres", area: "5 / 7", row: 3, surface: "#f0f3ee", base: "#c8cfc6", side: "#dce1da", weight: 400 },
] as const;

export default function Stack() {
  const [stage, setStage] = useState<Stage>(0);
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

  return (
    <div className="stack" aria-label="What Serio runs on">
      <div className="scene-cell">
        <Scene stage={stage} />
        <div className="scene-corner">
          <span className="dot" data-live={stage === 2} />
          Testnet
        </div>
      </div>

      {TILES.map((tile) => (
        <a
          key={tile.name}
          className="tile"
          href="#proof"
          style={
            {
              gridColumn: tile.area,
              gridRow: tile.row,
              "--surface": tile.surface,
              "--base": tile.base,
              "--side": tile.side,
            } as React.CSSProperties
          }
        >
          <span className="tile-face" style={{ fontWeight: tile.weight }}>
            {tile.name}
          </span>
        </a>
      ))}
    </div>
  );
}
