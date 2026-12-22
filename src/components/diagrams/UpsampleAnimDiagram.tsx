"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const X = [
  [1, 3],
  [5, 7],
];
const K = [
  [1, 0.5],
  [0.5, 0.25],
];
// Bilinear sampling positions with align_corners=False: (i + 0.5) / 2 - 0.5, clamped to [0, 1].
const POS = [0, 1, 2, 3].map((i) => Math.min(Math.max((i + 0.5) / 2 - 0.5, 0), 1));
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const NEAREST = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => X[i >> 1][j >> 1]));
const BILINEAR = POS.map((r) => POS.map((c) => lerp(lerp(X[0][0], X[0][1], c), lerp(X[1][0], X[1][1], c), r)));
const TRANSPOSED = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => X[i >> 1][j >> 1] * K[i % 2][j % 2]));
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100));
const row = (m: number[][], i: number) => m[i].map(fmt).join(", ");

type Mode = "start" | "nearest" | "bilinear" | "transposed";
type Frame = { mode: Mode; out: number[][] | null; shown: (i: number, j: number) => boolean; hi: (i: number, j: number) => boolean; inHi: (i: number, j: number) => boolean };

const none = () => false;
const all = () => true;
const block = (bi: number, bj: number) => (i: number, j: number) => i >> 1 === bi && j >> 1 === bj;
const blocksUpTo = (n: number) => (i: number, j: number) => (i >> 1) * 2 + (j >> 1) < n;
const rows = (list: number[]) => (i: number) => list.includes(i);

const frames: Frame[] = [
  { mode: "start", out: null, shown: none, hi: none, inHi: none },
  { mode: "nearest", out: NEAREST, shown: blocksUpTo(1), hi: block(0, 0), inHi: (i, j) => i === 0 && j === 0 },
  { mode: "nearest", out: NEAREST, shown: all, hi: none, inHi: none },
  { mode: "bilinear", out: BILINEAR, shown: (i) => rows([0])(i), hi: (i) => i === 0, inHi: (i) => i === 0 },
  { mode: "bilinear", out: BILINEAR, shown: (i) => rows([0, 3])(i), hi: (i) => i === 3, inHi: (i) => i === 1 },
  { mode: "bilinear", out: BILINEAR, shown: (i) => rows([0, 1, 3])(i), hi: (i) => i === 1, inHi: none },
  { mode: "bilinear", out: BILINEAR, shown: all, hi: (i) => i === 2, inHi: none },
  { mode: "transposed", out: TRANSPOSED, shown: blocksUpTo(1), hi: block(0, 0), inHi: (i, j) => i === 0 && j === 0 },
  { mode: "transposed", out: TRANSPOSED, shown: blocksUpTo(2), hi: block(0, 1), inHi: (i, j) => i === 0 && j === 1 },
  { mode: "transposed", out: TRANSPOSED, shown: all, hi: none, inHi: none },
];

const steps: AnimStep[] = [
  { label: `Start: a 2 × 2 map with the values ${X[0][0]}, ${X[0][1]}, ${X[1][0]} and ${X[1][1]} must become 4 × 4.`, ms: 2400 },
  { label: `Nearest neighbour: the value ${X[0][0]} is copied into the top-left 2 × 2 block of the output.` },
  { label: "Nearest neighbour: every value fills its own 2 × 2 block. Fast, but the result is blocky.", ms: 2400 },
  { label: `Bilinear: the new pixels sit at positions ${POS.join(", ")} between 1 and 3, so the top row is ${row(BILINEAR, 0)}.`, ms: 2600 },
  { label: `Bilinear: the bottom row mixes 5 and 7 the same way: ${row(BILINEAR, 3)}.`, ms: 2200 },
  { label: `Bilinear: the second row is 0.75 × top row + 0.25 × bottom row: ${row(BILINEAR, 1)}.`, ms: 2600 },
  { label: `Bilinear: the third row uses 0.25 and 0.75: ${row(BILINEAR, 2)}. The values now change smoothly.`, ms: 2600 },
  { label: `Transposed convolution: the value ${X[0][0]} multiplies the example kernel and writes ${[0, 1].flatMap((a) => [0, 1].map((b) => fmt(TRANSPOSED[a][b]))).join(", ")} into its 2 × 2 block.`, ms: 2600 },
  { label: `The value ${X[0][1]} writes ${X[0][1]} × kernel = ${[0, 1].flatMap((a) => [2, 3].map((b) => fmt(TRANSPOSED[a][b]))).join(", ")} into the next block. With stride 2 the blocks do not overlap.`, ms: 2600 },
  { label: "All four values are stamped: output size (2 − 1) × 2 + 2 = 4. Training learns the kernel, so the network chooses how to upsample.", ms: 3000 },
];

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const C = 46;
const IC = 46;
const KC = 30;

const TITLES: Record<Mode, string> = {
  start: "Upsample 2 × 2 to 4 × 4",
  nearest: "Nearest neighbour",
  bilinear: "Bilinear",
  transposed: "Transposed convolution",
};

/** Nearest, bilinear and transposed-convolution upsampling of the same 2 × 2 map, cell by cell. */
export function UpsampleAnimDiagram() {
  const inX = 16;
  const inY = 56;
  const outX = 170;
  const outY = 40;
  const kX = inX + 8;
  const kY = 180;
  return (
    <AnimatedDiagram
      title="Three ways to upsample"
      size="md"
      steps={steps}
      ariaLabel="Animation: the 2 by 2 map 1, 3, 5, 7 becomes 4 by 4 three times. Nearest neighbour copies each value into a 2 by 2 block. Bilinear gives the rows 1, 1.5, 2.5, 3 then 2, 2.5, 3.5, 4 then 4, 4.5, 5.5, 6 then 5, 5.5, 6.5, 7. Transposed convolution multiplies each value by a 2 by 2 kernel and writes the result into its block."
      caption="Nearest copies, bilinear averages, and transposed convolution learns its kernel."
    >
      {(s) => {
        const f = frames[s];
        const color = f.mode === "bilinear" ? CYAN : f.mode === "transposed" ? PINK : VIOLET;
        return (
          <svg viewBox="0 0 560 250" className="mx-auto h-auto w-full max-w-3xl">
            <g fill="currentColor" fontSize={14} fontWeight={600} textAnchor="middle">
              <text x={inX + IC} y={inY - 14}>Input 2 × 2</text>
              <text x={outX + 2 * C} y={outY - 14}>{TITLES[f.mode]}</text>
            </g>
            {X.map((r, i) =>
              r.map((v, j) => (
                <g key={`i${i}${j}`}>
                  <rect x={inX + j * IC} y={inY + i * IC} width={IC} height={IC} fill={f.inHi(i, j) ? color : VIOLET} fillOpacity={f.inHi(i, j) ? 0.45 : 0.08 + (v / 7) * 0.3} stroke="currentColor" strokeOpacity={0.35} />
                  <text x={inX + j * IC + IC / 2} y={inY + i * IC + IC / 2 + 6} textAnchor="middle" fontSize={17} fontWeight={600} fill="currentColor">
                    {v}
                  </text>
                </g>
              )),
            )}
            <g opacity={f.mode === "transposed" ? 1 : 0}>
              <text x={kX + KC} y={kY - 8} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.8}>
                kernel (example)
              </text>
              {K.map((r, i) =>
                r.map((v, j) => (
                  <g key={`k${i}${j}`}>
                    <rect x={kX + j * KC} y={kY + i * KC} width={KC} height={KC} fill={PINK} fillOpacity={0.1 + v * 0.25} stroke="currentColor" strokeOpacity={0.35} />
                    <text x={kX + j * KC + KC / 2} y={kY + i * KC + KC / 2 + 5} textAnchor="middle" fontSize={13} fill="currentColor">
                      {fmt(v)}
                    </text>
                  </g>
                )),
              )}
            </g>
            <text x={(inX + 2 * IC + outX) / 2} y={outY + 2 * C + 8} textAnchor="middle" fontSize={24} fill="currentColor" opacity={0.6}>
              →
            </text>
            {[0, 1, 2, 3].map((i) =>
              [0, 1, 2, 3].map((j) => {
                const shown = f.out !== null && f.shown(i, j);
                const v = f.out ? f.out[i][j] : 0;
                const hi = f.hi(i, j);
                return (
                  <g key={`o${i}${j}`}>
                    <rect x={outX + j * C} y={outY + i * C} width={C} height={C} fill={color} fillOpacity={shown ? (hi ? 0.5 : 0.08 + (v / 7) * 0.32) : 0} stroke="currentColor" strokeOpacity={0.3} />
                    <text x={outX + j * C + C / 2} y={outY + i * C + C / 2 + 5} textAnchor="middle" fontSize={15} fontWeight={hi ? 700 : 400} fill="currentColor" opacity={shown ? 1 : 0}>
                      {fmt(v)}
                    </text>
                  </g>
                );
              }),
            )}
            <g fill="currentColor" fontSize={13}>
              <text x={outX + 4 * C + 18} y={outY + 18} fontWeight={600}>
                {f.mode === "start" ? "4 × 4 output" : f.mode === "nearest" ? "copy" : f.mode === "bilinear" ? "weighted average" : "value × kernel"}
              </text>
              <text x={outX + 4 * C + 18} y={outY + 42} opacity={0.8}>
                {f.mode === "nearest" ? "no parameters" : f.mode === "bilinear" ? "weights 0, 0.25," : f.mode === "transposed" ? "learned kernel" : "size × 2"}
              </text>
              <text x={outX + 4 * C + 18} y={outY + 62} opacity={0.8}>
                {f.mode === "bilinear" ? "0.75, 1" : f.mode === "transposed" ? "stride 2" : ""}
              </text>
              <text x={outX + 4 * C + 18} y={outY + 96} opacity={0.6}>
                {f.mode === "transposed" ? "(n − 1) · s + k" : ""}
              </text>
              <text x={outX + 4 * C + 18} y={outY + 116} opacity={0.6}>
                {f.mode === "transposed" ? "= 1 · 2 + 2 = 4" : ""}
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
