"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

/** The running example of lesson 13: dark (0) on the left, bright (9) on the right, with a step in the edge. */
const IMG = [
  [0, 0, 0, 9, 9],
  [0, 0, 0, 9, 9],
  [0, 0, 9, 9, 9],
  [0, 0, 9, 9, 9],
  [0, 0, 9, 9, 9],
];

const g = (x: number, y: number) => Math.exp(-(x * x + y * y) / 2);
const gSum = [-1, 0, 1].reduce((s, y) => s + [-1, 0, 1].reduce((t, x) => t + g(x, y), 0), 0);
const GAUSS = [-1, 0, 1].map((y) => [-1, 0, 1].map((x) => Math.round((g(x, y) / gSum) * 10000) / 10000));

type Filter = { name: string; k: number[][]; kText?: string; centre: string; all: string };

const FILTERS: Filter[] = [
  {
    name: "Box blur",
    k: [0, 1, 2].map(() => [1 / 9, 1 / 9, 1 / 9]),
    kText: "1/9",
    centre: "every weight is 1/9, so the output is the plain average of the 9 pixels",
    all: "The sharp jump from 0 to 9 became a smooth ramp: 1, 4, 7 along the top row.",
  },
  {
    name: "Gaussian, σ = 1",
    k: GAUSS,
    centre: "the centre weight 0.204 is the largest, the corners 0.075 the smallest",
    all: "The same ramp, but gentler than the box blur: each pixel keeps more of its own value (0.68 instead of 1 in the top-left corner).",
  },
  {
    name: "Sharpen",
    k: [
      [0, -1, 0],
      [-1, 5, -1],
      [0, -1, 0],
    ],
    centre: "5 times the centre minus its 4 neighbours",
    all: "Flat pixels keep their value (0 stays 0, 9 stays 9). Next to the edge the values overshoot: −18 on the dark side, 27 on the bright side.",
  },
  {
    name: "Sobel x",
    k: [
      [-1, 0, 1],
      [-2, 0, 2],
      [-1, 0, 1],
    ],
    centre: "the right column minus the left column, the middle row counted twice",
    all: "Large values (up to 36) along the edge, where the brightness grows from left to right. 0 in the flat bottom-right corner.",
  },
  {
    name: "Sobel y",
    k: [
      [-1, -2, -1],
      [0, 0, 0],
      [1, 2, 1],
    ],
    centre: "the bottom row minus the top row, the middle column counted twice",
    all: "Only the step in the edge (rows 2 and 3) changes from top to bottom, so only the top two rows respond. The bottom row of the output is 0.",
  },
  {
    name: "Laplacian",
    k: [
      [0, 1, 0],
      [1, -4, 1],
      [0, 1, 0],
    ],
    centre: "the 4 neighbours minus 4 times the centre",
    all: "Positive on the dark side of the edge, negative on the bright side. The edge lies where the sign flips. Flat pixels give 0.",
  },
];

const conv = (k: number[][]) =>
  [0, 1, 2].map((i) => [0, 1, 2].map((j) => k.reduce((s, row, a) => s + row.reduce((t, kv, b) => t + kv * IMG[i + a][j + b], 0), 0)));

const OUT = FILTERS.map((f) => conv(f.k));
const isInt = (v: number) => Math.abs(v - Math.round(v)) < 1e-6;
const minus = (s: string) => s.replace("-", "−");
const fmt = (v: number, d = 2) => minus(isInt(v) ? String(Math.round(v)) : v.toFixed(d));
const fmtK = (f: Filter, v: number) => f.kText ?? (isInt(v) ? fmt(v) : v.toFixed(3));

const steps: AnimStep[] = [
  {
    label: (
      <>
        The running example: dark pixels (0) on the left, bright pixels (9) on the right, with a step in the edge. Every filter below computes the 9 inner pixels.
      </>
    ),
    ms: 3200,
  },
  ...FILTERS.flatMap((f, n): AnimStep[] => [
    {
      label: (
        <>
          <b className="text-foreground">{f.name}</b> at the centre pixel: {f.centre}. The 9 products add up to{" "}
          <b className="text-foreground">{fmt(OUT[n][1][1])}</b>.
        </>
      ),
      ms: 3400,
    },
    { label: <>{f.all}</>, ms: 3400 },
  ]),
];

const C = 34;
const K = 50;
const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";
const CYAN = "#22d3ee";
const PINK = "#f472b6";

function outFill(v: number, max: number) {
  const t = max ? Math.min(1, Math.abs(v) / max) : 0;
  return { fill: v < 0 ? PINK : CYAN, op: 0.06 + 0.45 * t };
}

/** Six classic kernels applied one after another to the same 5 x 5 image. */
export function FilterCompareAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Six kernels on the same 5 × 5 image"
      steps={steps}
      ariaLabel="Animation: a 5 by 5 image with dark pixels (0) on the left and bright pixels (9) on the right is filtered with six 3 by 3 kernels one after another: box blur, Gaussian, sharpen, Sobel x, Sobel y and Laplacian. For each kernel the animation shows the 9 products at the centre pixel and their sum, then the whole 3 by 3 output."
      caption="Same image, same multiply-and-add, different kernels. Cyan output cells are positive, pink cells negative; stronger colour means a larger value."
    >
      {(s) => {
        const n = s === 0 ? -1 : Math.floor((s - 1) / 2);
        const full = s > 0 && (s - 1) % 2 === 1;
        const f = n >= 0 ? FILTERS[n] : null;
        const out = n >= 0 ? OUT[n] : null;
        const max = out ? Math.max(...out.flat().map(Math.abs)) : 1;
        const win = s > 0 && !full;
        return (
          <div className="flex flex-wrap items-start justify-center gap-x-6 gap-y-3">
            <svg viewBox="0 0 400 228" className="h-auto w-full max-w-md">
              <g fontSize={14} fontWeight={600} fill="currentColor" textAnchor="middle">
                <text x={14 + (5 * C) / 2} y={18}>Image</text>
                <text x={232 + (3 * K) / 2} y={18}>{f ? f.name : "Kernel"}</text>
              </g>
              {IMG.map((row, i) =>
                row.map((v, j) => {
                  const inner = i >= 1 && i <= 3 && j >= 1 && j <= 3;
                  return (
                    <g key={`i${i}-${j}`}>
                      <rect
                        x={14 + j * C}
                        y={30 + i * C}
                        width={C}
                        height={C}
                        fill={v ? AMBER : "currentColor"}
                        fillOpacity={v ? 0.28 : 0.05}
                        stroke="currentColor"
                        strokeOpacity={0.25}
                      />
                      <text x={14 + j * C + C / 2} y={30 + i * C + C / 2 + 5} textAnchor="middle" fontSize={14} fill="currentColor" opacity={inner || s === 0 ? 1 : 0.55}>
                        {v}
                      </text>
                    </g>
                  );
                }),
              )}
              <rect x={14 + C} y={30 + C} width={3 * C} height={3 * C} rx={3} fill="none" stroke={VIOLET} strokeWidth={3} opacity={win ? 1 : s === 0 ? 0.5 : 0} strokeDasharray={s === 0 ? "5 4" : undefined} />
              <text x={14 + (5 * C) / 2} y={222} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.7}>
                {win ? "window at the centre pixel" : "inner 3 × 3 pixels get an output"}
              </text>
              <text x={210} y={30 + 1.5 * K + 9} textAnchor="middle" fontSize={24} fill="currentColor" opacity={0.6}>
                ×
              </text>
              {[0, 1, 2].map((i) =>
                [0, 1, 2].map((j) => {
                  const v = f ? f.k[i][j] : 0;
                  return (
                    <g key={`k${i}-${j}`}>
                      <rect x={232 + j * K} y={30 + i * K} width={K} height={K} fill={AMBER} fillOpacity={f ? 0.06 + 0.2 * Math.min(1, Math.abs(v) / Math.max(...f.k.flat().map(Math.abs))) : 0.04} stroke={AMBER} strokeOpacity={0.6} />
                      <text x={232 + j * K + K / 2} y={30 + i * K + K / 2 + 5} textAnchor="middle" fontSize={14} fill="currentColor" opacity={f ? 1 : 0}>
                        {f ? fmtK(f, v) : ""}
                      </text>
                    </g>
                  );
                }),
              )}
              <text x={232 + 1.5 * K} y={30 + 3 * K + 22} textAnchor="middle" fontSize={12} fill="currentColor" opacity={f ? 0.7 : 0}>
                {f ? `weights add up to ${fmt(f.k.flat().reduce((a, b) => a + b, 0))}` : ""}
              </text>
            </svg>

            <svg viewBox="0 0 400 228" className="h-auto w-full max-w-md">
              <g fontSize={14} fontWeight={600} fill="currentColor" textAnchor="middle">
                <text x={14 + (3 * K) / 2} y={18}>Products at the centre</text>
                <text x={236 + (3 * K) / 2} y={18}>Output (3 × 3)</text>
              </g>
              {[0, 1, 2].map((i) =>
                [0, 1, 2].map((j) => {
                  const p = f ? f.k[i][j] * IMG[i + 1][j + 1] : 0;
                  return (
                    <g key={`p${i}-${j}`}>
                      <rect x={14 + j * K} y={30 + i * K} width={K} height={K} fill={VIOLET} fillOpacity={f && p !== 0 ? (win ? 0.25 : 0.1) : 0.05} stroke="currentColor" strokeOpacity={0.25} />
                      <text x={14 + j * K + K / 2} y={30 + i * K + K / 2 + 5} textAnchor="middle" fontSize={14} fill="currentColor" opacity={win ? 1 : f ? 0.45 : 0}>
                        {f ? fmt(p) : ""}
                      </text>
                    </g>
                  );
                }),
              )}
              <text x={14 + 1.5 * K} y={30 + 3 * K + 22} textAnchor="middle" fontSize={13} fontWeight={600} fill="currentColor" opacity={win ? 1 : f ? 0.45 : 0}>
                {out ? `sum = ${fmt(out[1][1])}` : ""}
              </text>
              <text x={200} y={30 + 1.5 * K + 8} textAnchor="middle" fontSize={22} fill="currentColor" opacity={0.6}>
                →
              </text>
              {[0, 1, 2].map((i) =>
                [0, 1, 2].map((j) => {
                  const v = out ? out[i][j] : 0;
                  const shown = out && (full || (i === 1 && j === 1));
                  const c = outFill(v, max);
                  return (
                    <g key={`o${i}-${j}`}>
                      <rect x={236 + j * K} y={30 + i * K} width={K} height={K} fill={c.fill} fillOpacity={shown ? c.op : 0} stroke="currentColor" strokeOpacity={0.25} />
                      <text x={236 + j * K + K / 2} y={30 + i * K + K / 2 + 5} textAnchor="middle" fontSize={14} fontWeight={i === 1 && j === 1 ? 700 : 400} fill="currentColor" opacity={shown ? 1 : 0}>
                        {out ? fmt(v) : ""}
                      </text>
                    </g>
                  );
                }),
              )}
              <rect x={236 + K} y={30 + K} width={K} height={K} rx={3} fill="none" stroke={VIOLET} strokeWidth={3} opacity={win ? 1 : 0} />
              <text x={236 + 1.5 * K} y={30 + 3 * K + 22} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.7}>
                {f ? (full ? "all 9 outputs" : "the centre output first") : "empty until a kernel runs"}
              </text>
            </svg>
          </div>
        );
      }}
    </AnimatedDiagram>
  );
}
