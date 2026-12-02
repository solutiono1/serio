"use client";

import { useEffect, useRef } from "react";

export type Stage = 0 | 1 | 2;

const COLS = 5;
const ROWS = 5;
const VAULT: readonly [number, number] = [1, 1];
const WORKER: readonly [number, number] = [3, 2];

export default function Scene({ stage }: { stage: Stage }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<Stage>(stage);
  const applyRef = useRef<(s: Stage) => void>(() => {});

  useEffect(() => {
    applyRef.current(stage);
  }, [stage]);

  useEffect(() => {
    const wrapNode = wrapRef.current;
    const canvasNode = canvasRef.current;
    if (!wrapNode || !canvasNode) return;
    const context = canvasNode.getContext("2d");
    if (!context) return;

    const wrap: HTMLDivElement = wrapNode;
    const canvas: HTMLCanvasElement = canvasNode;
    const ctx: CanvasRenderingContext2D = context;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = false;
    let hovered: [number, number] | null = null;
    let coinT = 0;

    const tileW = () => Math.min(w / 6.6, h / 3.4);
    const tileH = () => tileW() * 0.55;

    function project(c: number, r: number) {
      const tw = tileW();
      const th = tileH();
      return {
        x: w * 0.5 + (c - r) * tw * 0.5,
        y: h * 0.2 + (c + r) * th * 0.5,
      };
    }

    function diamond(x: number, y: number, fill: string) {
      const tw = tileW();
      const th = tileH();
      ctx.beginPath();
      ctx.moveTo(x, y - th / 2);
      ctx.lineTo(x + tw / 2, y);
      ctx.lineTo(x, y + th / 2);
      ctx.lineTo(x - tw / 2, y);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = "rgba(8,10,9,0.2)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    function face(
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      x3: number,
      y3: number,
      x4: number,
      y4: number,
      fill: string,
    ) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.lineTo(x4, y4);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = "rgba(8,10,9,0.16)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    function drawTile(
      c: number,
      r: number,
      kind: "base" | "vault" | "worker",
      isHovered: boolean,
    ) {
      const { x, y } = project(c, r);
      const tw = tileW();
      const th = tileH();
      const sh = th * 0.95;
      const s = stageRef.current;
      const workerLit = kind === "worker" && s >= 1;

      face(
        x - tw / 2,
        y,
        x,
        y + th / 2,
        x,
        y + th / 2 + sh,
        x - tw / 2,
        y + sh,
        kind === "vault" ? "#c9a35f" : workerLit ? "#a9d4bb" : "#dde7da",
      );
      face(
        x,
        y + th / 2,
        x + tw / 2,
        y,
        x + tw / 2,
        y + sh,
        x,
        y + th / 2 + sh,
        kind === "vault" ? "#b48f4e" : workerLit ? "#8fbf9f" : "#cddac9",
      );

      const top = isHovered
        ? "#ffffff"
        : kind === "vault"
          ? "#e7c98d"
          : workerLit
            ? "#cfeadd"
            : "#f6faf4";

      diamond(x, y, top);
    }

    function drawStack(cx: number, cy: number, count: number, alpha: number) {
      ctx.save();
      ctx.globalAlpha = alpha;
      for (let i = 0; i < count; i += 1) {
        const y = cy - i * 5;
        ctx.beginPath();
        ctx.ellipse(cx, y, 9, 4.2, 0, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? "#c99a3a" : "#e0b95c";
        ctx.fill();
        ctx.strokeStyle = "rgba(90,60,10,0.35)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawVault(cx: number, cy: number) {
      const s = 13;
      const hgt = 11;
      ctx.beginPath();
      ctx.moveTo(cx - s, cy - s * 0.5);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + hgt);
      ctx.lineTo(cx - s, cy - s * 0.5 + hgt);
      ctx.closePath();
      ctx.fillStyle = "#2b302c";
      ctx.fill();
      ctx.strokeStyle = "rgba(8,10,9,0.5)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + s, cy - s * 0.5);
      ctx.lineTo(cx + s, cy - s * 0.5 + hgt);
      ctx.lineTo(cx, cy + hgt);
      ctx.closePath();
      ctx.fillStyle = "#3d443f";
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy - s);
      ctx.lineTo(cx + s, cy - s * 0.5);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx - s, cy - s * 0.5);
      ctx.closePath();
      ctx.fillStyle = "#151816";
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.fillRect(cx - 2, cy - s * 0.66, 4, 2);
    }

    function drawParcel(cx: number, cy: number) {
      const s = 11;
      const hgt = 12;
      ctx.beginPath();
      ctx.moveTo(cx - s, cy - s * 0.5);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + hgt);
      ctx.lineTo(cx - s, cy - s * 0.5 + hgt);
      ctx.closePath();
      ctx.fillStyle = "#f2f5f1";
      ctx.fill();
      ctx.strokeStyle = "rgba(8,10,9,0.3)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + s, cy - s * 0.5);
      ctx.lineTo(cx + s, cy - s * 0.5 + hgt);
      ctx.lineTo(cx, cy + hgt);
      ctx.closePath();
      ctx.fillStyle = "#dfe6dc";
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy - s);
      ctx.lineTo(cx + s, cy - s * 0.5);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx - s, cy - s * 0.5);
      ctx.closePath();
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "rgba(8,10,9,0.35)";
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.45, cy - s * 0.22);
      ctx.lineTo(cx + s * 0.45, cy - s * 0.72);
      ctx.stroke();
    }

    function draw() {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      for (let s = 0; s <= COLS + ROWS - 2; s += 1) {
        for (let c = 0; c < COLS; c += 1) {
          const r = s - c;
          if (r < 0 || r >= ROWS) continue;
          const isVault = c === VAULT[0] && r === VAULT[1];
          const isWorker = c === WORKER[0] && r === WORKER[1];
          const isHovered = !!hovered && hovered[0] === c && hovered[1] === r;
          drawTile(
            c,
            r,
            isVault ? "vault" : isWorker ? "worker" : "base",
            isHovered,
          );
        }
      }

      const vault = project(VAULT[0], VAULT[1]);
      const worker = project(WORKER[0], WORKER[1]);
      const s = stageRef.current;

      drawVault(vault.x, vault.y - 22);

      if (s >= 1) {
        // route from vault to worker
        ctx.save();
        ctx.setLineDash([2, 6]);
        ctx.strokeStyle = "rgba(8,10,9,0.26)";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(vault.x + 16, vault.y - 10);
        ctx.quadraticCurveTo(
          (vault.x + worker.x) / 2,
          Math.min(vault.y, worker.y) - 84,
          worker.x,
          worker.y - 6,
        );
        ctx.stroke();
        ctx.restore();
      }

      if (s < 2) {
        drawStack(vault.x + 18, vault.y - 4, 3, 1);
        if (s === 1) drawParcel(worker.x, worker.y - 26);
      } else {
        drawStack(vault.x + 18, vault.y - 4, 2, 0.5);
        if (coinT < 1) {
          const x = vault.x + (worker.x - vault.x) * coinT;
          const y =
            vault.y +
            (worker.y - vault.y) * coinT -
            Math.sin(Math.PI * coinT) * 34;
          drawStack(x, y - 12, 1, 1);
        } else {
          drawStack(worker.x, worker.y - 12, 1, 1);
        }
      }
    }

    function tick() {
      raf = 0;
      const target = stageRef.current === 2 ? 1 : 0;
      coinT += (target - coinT) * 0.16;
      if (Math.abs(target - coinT) < 0.002) coinT = target;
      draw();
      if (coinT !== target) raf = requestAnimationFrame(tick);
    }

    function ensureTick() {
      if (!visible) return;
      if (reduce.matches) coinT = stageRef.current === 2 ? 1 : 0;
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function resize() {
      const rect = wrap.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function hit(mx: number, my: number): [number, number] | null {
      const tw = tileW();
      const th = tileH();
      const dx = mx - w * 0.5;
      const dy = my - h * 0.2;
      const c = Math.round((dx / (tw / 2) + dy / (th / 2)) / 2);
      const r = Math.round((dy / (th / 2) - dx / (tw / 2)) / 2);
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;
      return [c, r];
    }

    function onMove(e: PointerEvent) {
      const rect = canvas.getBoundingClientRect();
      const cell = hit(e.clientX - rect.left, e.clientY - rect.top);
      const same =
        hovered && cell && hovered[0] === cell[0] && hovered[1] === cell[1];
      if (same) return;
      hovered = cell;
      draw();
    }

    function onLeave() {
      hovered = null;
      draw();
    }

    applyRef.current = (next: Stage) => {
      stageRef.current = next;
      draw();
      ensureTick();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    const io = new IntersectionObserver(
      (entries) => {
        visible = !!entries[0]?.isIntersecting;
        if (visible) ensureTick();
      },
      { threshold: 0.2 },
    );
    io.observe(wrap);

    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    const onMotion = () => ensureTick();
    reduce.addEventListener("change", onMotion);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      reduce.removeEventListener("change", onMotion);
    };
  }, []);

  const state = stage === 2 ? "paid" : stage === 1 ? "delivered" : "locked";

  return (
    <div
      className="scene"
      ref={wrapRef}
      role="img"
      aria-label="An escrow ledger: funds locked in a vault, delivered, then released to a worker."
    >
      <canvas ref={canvasRef} aria-hidden="true" />
      <div className="readout" aria-live="polite">
        <span className="readout-k">Milestone 01</span>
        <strong>1,200</strong>
        <span className="readout-u">USDT</span>
        <span className="state" data-state={state}>
          {stage === 2 ? "PAID · 0.8s" : stage === 1 ? "DELIVERED" : "LOCKED"}
        </span>
      </div>
    </div>
  );
}
