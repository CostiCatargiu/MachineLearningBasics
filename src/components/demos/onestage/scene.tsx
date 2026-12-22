import type { Box } from "../detection/geometry";

// Shapes for the one-stage detector demos. Drawn with plain shapes so they look the same in both themes.

export type Kind = "car" | "person" | "dog";
export type Obj = { kind: Kind; name: string; box: Box; color: string };

export const CYAN = "#22d3ee";
export const PINK = "#f472b6";
export const AMBER = "#fbbf24";
export const GREEN = "#34d399";
export const VIOLET = "#7c5cff";
export const RED = "#f87171";

export const center = (b: Box) => ({ x: (b.x1 + b.x2) / 2, y: (b.y1 + b.y2) / 2 });

function Car({ box, color }: { box: Box; color: string }) {
  const { x1, y1, x2, y2 } = box;
  const w = x2 - x1;
  const h = y2 - y1;
  const r = h * 0.17;
  return (
    <g>
      <polygon
        points={`${x1 + 0.18 * w},${y1 + 0.42 * h} ${x1 + 0.3 * w},${y1 + 0.02 * h} ${x1 + 0.72 * w},${y1 + 0.02 * h} ${x1 + 0.86 * w},${y1 + 0.42 * h}`}
        fill={color}
      />
      <polygon
        points={`${x1 + 0.27 * w},${y1 + 0.4 * h} ${x1 + 0.35 * w},${y1 + 0.12 * h} ${x1 + 0.68 * w},${y1 + 0.12 * h} ${x1 + 0.77 * w},${y1 + 0.4 * h}`}
        fill="white"
        fillOpacity={0.45}
      />
      <rect x={x1} y={y1 + 0.38 * h} width={w} height={0.46 * h} rx={Math.min(8, h * 0.12)} fill={color} />
      <rect x={x2 - 0.07 * w} y={y1 + 0.5 * h} width={0.05 * w} height={0.08 * h} fill={AMBER} />
      {[0.22, 0.78].map((f) => (
        <circle key={f} cx={x1 + f * w} cy={y2 - r} r={r} fill="#1e293b" stroke="#94a3b8" strokeWidth={Math.max(1, h * 0.02)} />
      ))}
    </g>
  );
}

function Person({ box, color }: { box: Box; color: string }) {
  const { x1, y1, x2, y2 } = box;
  const w = x2 - x1;
  const h = y2 - y1;
  const cx = x1 + w / 2;
  const sw = Math.max(1.5, w * 0.16);
  return (
    <g stroke={color} strokeWidth={sw} strokeLinecap="round" fill="none">
      <circle cx={cx} cy={y1 + 0.1 * h} r={0.09 * h} fill={color} stroke="none" />
      <line x1={cx} y1={y1 + 0.22 * h} x2={cx} y2={y1 + 0.58 * h} />
      <line x1={cx} y1={y1 + 0.28 * h} x2={x1 + 0.08 * w} y2={y1 + 0.52 * h} />
      <line x1={cx} y1={y1 + 0.28 * h} x2={x2 - 0.08 * w} y2={y1 + 0.5 * h} />
      <line x1={cx} y1={y1 + 0.58 * h} x2={x1 + 0.15 * w} y2={y2 - sw / 2} />
      <line x1={cx} y1={y1 + 0.58 * h} x2={x2 - 0.15 * w} y2={y2 - sw / 2} />
    </g>
  );
}

function Dog({ box, color }: { box: Box; color: string }) {
  const { x1, y1, x2, y2 } = box;
  const w = x2 - x1;
  const h = y2 - y1;
  const sw = Math.max(1.5, h * 0.1);
  return (
    <g>
      <g stroke={color} strokeWidth={sw} strokeLinecap="round">
        {[0.2, 0.34, 0.62, 0.76].map((f) => (
          <line key={f} x1={x1 + f * w} y1={y1 + 0.55 * h} x2={x1 + f * w} y2={y2 - sw / 2} />
        ))}
        <line x1={x1 + 0.12 * w} y1={y1 + 0.45 * h} x2={x1 + 0.02 * w} y2={y1 + 0.18 * h} />
      </g>
      <ellipse cx={x1 + 0.47 * w} cy={y1 + 0.5 * h} rx={0.36 * w} ry={0.2 * h} fill={color} />
      <circle cx={x1 + 0.84 * w} cy={y1 + 0.3 * h} r={0.2 * h} fill={color} />
      <ellipse cx={x1 + 0.94 * w} cy={y1 + 0.36 * h} rx={0.07 * w} ry={0.1 * h} fill={color} />
      <ellipse cx={x1 + 0.78 * w} cy={y1 + 0.2 * h} rx={0.05 * w} ry={0.15 * h} fill="#1e293b" fillOpacity={0.5} />
    </g>
  );
}

export function ObjShape({ o }: { o: Obj }) {
  if (o.kind === "car") return <Car box={o.box} color={o.color} />;
  if (o.kind === "person") return <Person box={o.box} color={o.color} />;
  return <Dog box={o.box} color={o.color} />;
}

/** Sky line, a few buildings and a road. Put it inside an svg with className "text-foreground". */
export function Backdrop({ w, h, horizon }: { w: number; h: number; horizon: number }) {
  const s = w / 448;
  const buildings = [
    [16, 60, 70],
    [86, 44, 44],
    [140, 66, 96],
    [236, 40, 58],
    [300, 54, 82],
    [366, 70, 50],
  ];
  return (
    <g>
      {buildings.map(([x, bw, bh]) => (
        <rect key={x} x={x * s} y={horizon - bh * s} width={bw * s} height={bh * s} fill="currentColor" fillOpacity={0.07} />
      ))}
      <rect x={0} y={horizon} width={w} height={h - horizon} fill="currentColor" fillOpacity={0.06} />
      <line x1={0} x2={w} y1={horizon} y2={horizon} stroke="currentColor" strokeOpacity={0.2} />
      <line
        x1={0}
        x2={w}
        y1={h - 18 * s}
        y2={h - 18 * s}
        stroke="currentColor"
        strokeOpacity={0.22}
        strokeWidth={3 * s}
        strokeDasharray={`${24 * s} ${18 * s}`}
      />
    </g>
  );
}
