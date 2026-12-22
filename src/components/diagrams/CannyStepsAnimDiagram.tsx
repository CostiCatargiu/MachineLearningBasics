"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

/** A dark region (1) next to a bright region (8), with one noisy pixel (15). */
const IMG = [
  [1, 1, 1, 1, 8, 8, 8],
  [1, 1, 1, 1, 8, 8, 8],
  [1, 1, 1, 8, 8, 8, 8],
  [1, 15, 1, 8, 8, 8, 8],
  [1, 1, 1, 8, 8, 8, 8],
  [1, 1, 1, 8, 8, 8, 8],
];
const H = IMG.length;
const W = IMG[0].length;
const HIGH = 21;
const LOW = 10;

type Grid = number[][];
const at = (g: Grid, y: number, x: number) => g[Math.min(H - 1, Math.max(0, y))][Math.min(W - 1, Math.max(0, x))];
const conv = (g: Grid, k: Grid): Grid =>
  g.map((row, y) =>
    row.map((_, x) => {
      let s = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s += k[a + 1][b + 1] * at(g, y + a, x + b);
      return s;
    }),
  );

const BLUR = conv(IMG, [
  [1 / 16, 2 / 16, 1 / 16],
  [2 / 16, 4 / 16, 2 / 16],
  [1 / 16, 2 / 16, 1 / 16],
]);
const GX = conv(BLUR, [
  [-1, 0, 1],
  [-2, 0, 2],
  [-1, 0, 1],
]);
const GY = conv(BLUR, [
  [-1, -2, -1],
  [0, 0, 0],
  [1, 2, 1],
]);
const MAG = GX.map((r, y) => r.map((v, x) => Math.hypot(v, GY[y][x])));
/** Gradient direction rounded to 0, 45, 90 or 135 degrees (unsigned). */
const DIR = GX.map((r, y) =>
  r.map((v, x) => {
    const a = (((Math.atan2(GY[y][x], v) * 180) / Math.PI) % 180 + 180) % 180;
    return a < 22.5 || a >= 157.5 ? 0 : a < 67.5 ? 45 : a < 112.5 ? 90 : 135;
  }),
);
const STEP: Record<number, [number, number]> = { 0: [0, 1], 45: [1, 1], 90: [1, 0], 135: [1, -1] };
const inside = (y: number, x: number) => y >= 0 && y < H && x >= 0 && x < W;
const NMS = MAG.map((r, y) =>
  r.map((v, x) => {
    const [dy, dx] = STEP[DIR[y][x]];
    const p = inside(y + dy, x + dx) ? MAG[y + dy][x + dx] : 0;
    const q = inside(y - dy, x - dx) ? MAG[y - dy][x - dx] : 0;
    return v >= p && v > q ? v : 0;
  }),
);
/** 2 strong, 1 weak, 0 dropped. */
const CLASS = NMS.map((r) => r.map((v) => (v >= HIGH ? 2 : v >= LOW ? 1 : 0)));
const EDGE = (() => {
  const e = CLASS.map((r) => r.map((c) => c === 2));
  let changed = true;
  while (changed) {
    changed = false;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (!e[y][x] && CLASS[y][x] === 1)
          for (let a = -1; a <= 1; a++)
            for (let b = -1; b <= 1; b++)
              if (inside(y + a, x + b) && e[y + a][x + b]) {
                e[y][x] = true;
                changed = true;
              }
  }
  return e;
})();

const EX = { y: 5, x: 3 };
const [exDy, exDx] = STEP[DIR[EX.y][EX.x]];
const f1 = (v: number) => v.toFixed(1);
const f2 = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2));

const STAGES = ["Input", "1. Gaussian blur", "2. Gradient strength", "2. Gradient direction", "3. Non-maximum suppression", "4. Two thresholds", "4. Hysteresis", "Edge map"];

const steps: AnimStep[] = [
  { label: <>A dark region (1) meets a bright region (8). The pixel with value 15 in row 4 is noise, not an edge.</>, ms: 3000 },
  { label: <>Blur with the 3 × 3 Gaussian (1, 2, 1 / 2, 4, 2 / 1, 2, 1, divided by 16). The noisy 15 shrinks to 4.5, and the jump from 1 to 8 spreads over 3 pixels.</>, ms: 3200 },
  { label: <>Sobel x and Sobel y on the blurred grid, then the strength √(Gx² + Gy²). The edge is now a band about 3 pixels wide, and the noise still leaves values up to 12.8.</>, ms: 3400 },
  { label: <>The direction of each gradient, rounded to 0°, 45°, 90° or 135°. Along most of the edge it is 0°: the arrows point across the edge, from dark to bright.</>, ms: 3000 },
  {
    label: (
      <>
        Keep a pixel only if it beats its two neighbours along its direction. Row {EX.y + 1}: {f1(MAG[EX.y][EX.x])} beats {f1(MAG[EX.y - exDy][EX.x - exDx])} and {f1(MAG[EX.y + exDy][EX.x + exDx])}, so it stays. The 3-pixel band becomes a line 1 pixel wide.
      </>
    ),
    ms: 3800,
  },
  { label: <>Strong pixels (at least {HIGH}, amber) are edges for sure. Weak pixels ({LOW} up to {HIGH}, cyan) are only candidates. Everything below {LOW} is dropped.</>, ms: 3400 },
  { label: <>Hysteresis: a weak pixel becomes an edge if it touches an edge pixel, so the edge grows down the column. The two weak pixels left by the noise touch no edge and are dropped.</>, ms: 3600 },
  { label: <>The result: one clean line, 1 pixel wide, exactly where dark meets bright. The noise is gone.</>, ms: 3000 },
];

const C = 44;
const X0 = 8;
const Y0 = 30;
const AMBER = "#fbbf24";
const CYAN = "#22d3ee";
const VIOLET = "#7c5cff";
const GREEN = "#34d399";

/** The four stages of the Canny edge detector on a 6 x 7 grid. */
export function CannyStepsAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Canny edge detection, step by step"
      size="md"
      steps={steps}
      ariaLabel="Animation of the Canny edge detector on a 6 by 7 grid with a dark region, a bright region and one noisy pixel. It blurs the grid, computes the Sobel gradient strength and direction, keeps only the local maxima along the gradient direction, splits them into strong and weak pixels with two thresholds, and keeps weak pixels only where they connect to strong ones. The result is a single line one pixel wide along the boundary; the noisy pixel disappears."
      caption={`Thresholds in this example: high = ${HIGH}, low = ${LOW}. Amber = strong, cyan = weak, green = final edge.`}
    >
      {(s) => (
        <svg viewBox={`0 0 ${X0 * 2 + W * C} ${Y0 + H * C + 30}`} className="mx-auto h-auto w-full max-w-sm">
          <text x={X0 + (W * C) / 2} y={18} textAnchor="middle" fontSize={15} fontWeight={600} fill="currentColor">
            {STAGES[s]}
          </text>
          {IMG.map((row, y) =>
            row.map((v, x) => {
              let text = "";
              let fill = "currentColor";
              let op = 0.04;
              let textOp = 1;
              if (s === 0) {
                text = String(v);
                fill = v === 15 ? "#f472b6" : AMBER;
                op = v === 15 ? 0.45 : (v / 15) * 0.4;
              } else if (s === 1) {
                text = f2(Math.round(BLUR[y][x] * 100) / 100);
                fill = AMBER;
                op = (BLUR[y][x] / 8) * 0.35;
              } else if (s === 2 || s === 3) {
                text = s === 2 ? f1(MAG[y][x]) : "";
                fill = VIOLET;
                op = (MAG[y][x] / 22) * 0.5;
              } else if (s === 4) {
                const kept = NMS[y][x] > 0;
                text = f1(MAG[y][x]);
                textOp = kept ? 1 : 0.3;
                fill = VIOLET;
                op = kept ? (MAG[y][x] / 22) * 0.55 : 0.03;
              } else if (s === 5 || s === 6) {
                const c = CLASS[y][x];
                const e = s === 6 && EDGE[y][x];
                const dropped = s === 6 && c === 1 && !EDGE[y][x];
                text = c ? f1(NMS[y][x]) : "";
                fill = e ? GREEN : c === 2 ? AMBER : CYAN;
                op = dropped ? 0.04 : c ? 0.4 : 0.03;
                textOp = dropped ? 0.3 : 1;
              } else {
                fill = GREEN;
                op = EDGE[y][x] ? 0.6 : 0.03;
              }
              const isEx = s === 4 && ((y === EX.y && x === EX.x) || (y === EX.y - exDy && x === EX.x - exDx) || (y === EX.y + exDy && x === EX.x + exDx));
              return (
                <g key={`${y}-${x}`}>
                  <rect x={X0 + x * C} y={Y0 + y * C} width={C} height={C} fill={fill} fillOpacity={op} stroke={isEx ? AMBER : "currentColor"} strokeOpacity={isEx ? 1 : 0.22} strokeWidth={isEx ? 3 : 1} />
                  <text x={X0 + x * C + C / 2} y={Y0 + y * C + C / 2 + 5} textAnchor="middle" fontSize={13} fill="currentColor" opacity={text ? textOp : 0}>
                    {text}
                  </text>
                  {s === 3 && MAG[y][x] > 2 && (
                    <g transform={`rotate(${DIR[y][x]} ${X0 + x * C + C / 2} ${Y0 + y * C + C / 2})`}>
                      <line x1={X0 + x * C + C / 2 - 13} y1={Y0 + y * C + C / 2} x2={X0 + x * C + C / 2 + 11} y2={Y0 + y * C + C / 2} stroke="currentColor" strokeWidth={2} opacity={0.4 + 0.6 * Math.min(1, MAG[y][x] / 20)} />
                      <path d={`M${X0 + x * C + C / 2 + 14} ${Y0 + y * C + C / 2} l-7 -5 v10 z`} fill="currentColor" opacity={0.4 + 0.6 * Math.min(1, MAG[y][x] / 20)} />
                    </g>
                  )}
                </g>
              );
            }),
          )}
          <text x={X0 + (W * C) / 2} y={Y0 + H * C + 21} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.7}>
            {s === 3
              ? "arrows: gradient direction (pixels with strength above 2)"
              : s === 4
                ? `amber outline: one pixel and its 2 neighbours along ${DIR[EX.y][EX.x]}°`
                : s >= 5 && s <= 6
                  ? `strong ≥ ${HIGH}, weak ${LOW} to ${HIGH}`
                  : `${H} × ${W} pixels`}
          </text>
        </svg>
      )}
    </AnimatedDiagram>
  );
}
