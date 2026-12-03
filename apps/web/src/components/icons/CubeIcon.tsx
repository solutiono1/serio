/**
 * The isometric icon primitive (design.md §11 / decision D28).
 *
 * A flat-shaded isometric cube — same projection ratio as the landing canvas (tileH = tileW *
 * 0.55, see Scene.tsx) and the same three-face idea as the `.raised-face` button bevels. No
 * gradients, no blur, no drop shadow, 0 radius. Every semantic icon below is this cube recolored
 * plus one small flat glyph on its top face — never a separate illustration style.
 */

const RATIO = 0.55;

type Mark = "dot" | "check" | "x" | "bar" | "ring" | "flag" | "lines" | "key" | "none";

function TopMark({ mark, color }: { mark: Mark; color: string }) {
  switch (mark) {
    case "dot":
      return <circle cx={0} cy={0} r={3.6} fill={color} />;
    case "ring":
      return <circle cx={0} cy={0} r={4.2} fill="none" stroke={color} strokeWidth={2.2} />;
    case "check":
      return (
        <polyline
          points="-5,0 -1.5,3.6 5.5,-4.4"
          fill="none"
          stroke={color}
          strokeWidth={2.4}
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      );
    case "x":
      return (
        <>
          <line x1={-4.4} y1={-3} x2={4.4} y2={3} stroke={color} strokeWidth={2.2} />
          <line x1={-4.4} y1={3} x2={4.4} y2={-3} stroke={color} strokeWidth={2.2} />
        </>
      );
    case "bar":
      return <rect x={-5} y={-1.4} width={10} height={2.8} fill={color} />;
    case "flag":
      return <polygon points="-3,-4.5 4.5,-1.5 -3,1.5" fill={color} />;
    case "lines":
      return (
        <>
          <rect x={-5} y={-3.5} width={10} height={1.8} fill={color} />
          <rect x={-5} y={0} width={7} height={1.8} fill={color} />
          <rect x={-5} y={3.5} width={9} height={1.8} fill={color} />
        </>
      );
    case "key":
      return (
        <>
          <circle cx={-2.2} cy={-1.6} r={1.6} fill="none" stroke={color} strokeWidth={1.7} />
          <line x1={-0.7} y1={-0.1} x2={2.8} y2={3.4} stroke={color} strokeWidth={1.7} />
          <line x1={1.6} y1={2.2} x2={2.9} y2={0.9} stroke={color} strokeWidth={1.7} />
        </>
      );
    default:
      return null;
  }
}

export function CubeIcon({
  size = 24,
  depth = 7,
  top,
  left,
  right,
  stroke,
  mark = "none",
  markColor = "#080a09",
  label,
}: {
  size?: number;
  depth?: number;
  top: string;
  left: string;
  right: string;
  stroke?: string;
  mark?: Mark;
  markColor?: string;
  label?: string;
}) {
  const s = 11; // cube half-width in local coordinate space
  const cy = -depth / 2; // vertically center the whole extruded shape in the viewBox
  const N = { x: 0, y: cy - s * RATIO };
  const E = { x: s, y: cy };
  const S = { x: 0, y: cy + s * RATIO };
  const W = { x: -s, y: cy };
  const Sd = { x: 0, y: cy + s * RATIO + depth };
  const Ed = { x: s, y: cy + depth };
  const Wd = { x: -s, y: cy + depth };

  const pt = (p: { x: number; y: number }) => `${p.x},${p.y}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="-16 -16 32 32"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <g strokeLinejoin="miter">
        <polygon points={`${pt(W)} ${pt(S)} ${pt(Sd)} ${pt(Wd)}`} fill={left} stroke={stroke} strokeWidth={stroke ? 0.6 : 0} />
        <polygon points={`${pt(S)} ${pt(E)} ${pt(Ed)} ${pt(Sd)}`} fill={right} stroke={stroke} strokeWidth={stroke ? 0.6 : 0} />
        <polygon points={`${pt(N)} ${pt(E)} ${pt(S)} ${pt(W)}`} fill={top} stroke={stroke} strokeWidth={stroke ? 0.6 : 0} />
      </g>
      <g transform={`translate(0, ${cy})`}>
        <TopMark mark={mark} color={markColor} />
      </g>
    </svg>
  );
}
