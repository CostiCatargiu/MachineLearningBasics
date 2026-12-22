"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const image = [
  [1, 2, 0, 1, 3],
  [0, 1, 3, 1, 0],
  [2, 1, 0, 2, 1],
  [1, 0, 2, 3, 1],
  [3, 1, 1, 0, 2],
];
const n = image.length;
const k = 3;
const p = 1;
const stride = 2;
const np = n + 2 * p;
const padded = Array.from({ length: np }, (_, i) =>
  Array.from({ length: np }, (_, j) => (i >= p && i < n + p && j >= p && j < n + p ? image[i - p][j - p] : 0)),
);
const m = Math.floor((n + 2 * p - k) / stride) + 1;
const positions = Array.from({ length: m * m }, (_, q) => [Math.floor(q / m) * stride, (q % m) * stride] as const);
const sums = positions.map(([i, j]) => {
  let total = 0;
  for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) total += padded[i + a][j + b];
  return total;
});
const zerosIn = positions.map(([i, j]) => {
  let z = 0;
  for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) if (i + a < p || j + b < p || i + a >= n + p || j + b >= n + p) z++;
  return z;
});

const steps: AnimStep[] = [
  { label: `Padding ${p} adds a ring of zeros around the ${n} × ${n} image, so it becomes ${np} × ${np}. The kernel is all 1s: it adds up the ${k * k} pixels under it.`, ms: 2600 },
  ...positions.map(([i, j], q) => ({
    label: (
      <>
        Window at row {i + 1}, column {j + 1} of the padded grid: the 9 pixels add up to <b className="text-foreground">{sums[q]}</b>
        {zerosIn[q] > 0 ? `, and ${zerosIn[q]} of them are padding zeros.` : ", with no padding under it."}
        {q % m === m - 1 && q < m * m - 1 ? ` The row is done, so the window jumps ${stride} rows down.` : q < m * m - 1 ? ` Next it jumps ${stride} columns right.` : ""}
      </>
    ),
    ms: q < 2 ? 2400 : 1700,
  })),
  { label: `Done: ${m * m} positions give a ${m} × ${m} feature map, as the formula says: ⌊(${n} + ${2 * p} − ${k}) / ${stride}⌋ + 1 = ${m}.`, ms: 3000 },
];

const C = 36;
const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";

/** A 3 × 3 window with padding 1 and stride 2 jumping over a 5 × 5 image and filling a 3 × 3 feature map. */
export function PadStrideAnimDiagram() {
  const gX = 14;
  const gY = 40;
  const oX = 340;
  const oY = gY + C * 2;
  const tX = oX + m * C + 22;
  return (
    <AnimatedDiagram
      title="Padding 1 and stride 2"
      size="md"
      steps={steps}
      ariaLabel={`Animation: a 5 by 5 image gets a ring of zeros, which makes it 7 by 7. A 3 by 3 window that adds up its pixels jumps 2 pixels at a time and visits ${m * m} positions. Each sum fills one cell of a ${m} by ${m} feature map.`}
      caption="The zeros let the window sit over the border. The stride of 2 skips every other position, so the output is smaller than the input."
    >
      {(s) => {
        const q = Math.min(Math.max(s - 1, 0), m * m - 1);
        const [wi, wj] = positions[q];
        const showWindow = s >= 1 && s <= m * m;
        const filled = s === 0 ? 0 : s > m * m ? m * m : s;
        return (
          <svg viewBox="0 0 640 318" className="mx-auto h-auto w-full max-w-3xl">
            <g fontSize={15} fontWeight={600} fill="currentColor" textAnchor="middle">
              <text x={gX + (np * C) / 2} y={gY - 14}>{`Padded input (${np} × ${np})`}</text>
              <text x={oX + (m * C) / 2} y={oY - 14}>{`Output (${m} × ${m})`}</text>
            </g>

            {padded.map((row, i) =>
              row.map((v, j) => {
                const pad = i < p || j < p || i >= n + p || j >= n + p;
                const on = showWindow && i >= wi && i < wi + k && j >= wj && j < wj + k;
                return (
                  <g key={`p${i}-${j}`}>
                    <rect
                      x={gX + j * C}
                      y={gY + i * C}
                      width={C}
                      height={C}
                      fill={on ? VIOLET : pad ? PINK : "currentColor"}
                      fillOpacity={on ? 0.28 : pad ? 0.1 : 0.04 + (v / 3) * 0.16}
                      stroke="currentColor"
                      strokeOpacity={pad ? 0.15 : 0.3}
                      strokeDasharray={pad ? "3 3" : undefined}
                    />
                    <text x={gX + j * C + C / 2} y={gY + i * C + C / 2 + 5} textAnchor="middle" fontSize={15} fill="currentColor" opacity={pad ? 0.45 : on ? 1 : 0.75}>
                      {v}
                    </text>
                  </g>
                );
              }),
            )}
            <rect
              x={gX}
              y={gY}
              width={k * C}
              height={k * C}
              rx={4}
              fill="none"
              stroke={VIOLET}
              strokeWidth={3.5}
              opacity={showWindow ? 1 : 0}
              style={{ transform: `translate(${wj * C}px, ${wi * C}px)` }}
            />

            <text x={(gX + np * C + oX) / 2} y={oY + (m * C) / 2 + 9} textAnchor="middle" fontSize={26} fill="currentColor" opacity={0.6}>
              →
            </text>

            {sums.map((v, idx) => {
              const i = Math.floor(idx / m);
              const j = idx % m;
              const done = idx < filled;
              const now = showWindow && idx === q;
              return (
                <g key={`o${idx}`}>
                  <rect x={oX + j * C} y={oY + i * C} width={C} height={C} fill={now ? VIOLET : CYAN} fillOpacity={done ? (now ? 0.35 : 0.12 + (v / 13) * 0.3) : 0} stroke="currentColor" strokeOpacity={0.3} />
                  <text x={oX + j * C + C / 2} y={oY + i * C + C / 2 + 5} textAnchor="middle" fontSize={15} fontWeight={now ? 700 : 400} fill="currentColor" opacity={done ? 1 : 0}>
                    {v}
                  </text>
                </g>
              );
            })}
            <rect x={oX} y={oY} width={C} height={C} rx={3} fill="none" stroke={VIOLET} strokeWidth={3} opacity={showWindow ? 1 : 0} style={{ transform: `translate(${(q % m) * C}px, ${Math.floor(q / m) * C}px)` }} />

            <g fontSize={14} fill="currentColor">
              <text x={tX} y={oY + 6} fontWeight={600}>{`n = ${n}, k = ${k}`}</text>
              <text x={tX} y={oY + 28} fontWeight={600}>{`p = ${p}, s = ${stride}`}</text>
              <text x={tX} y={oY + 58} opacity={0.8}>{`⌊(${n} + ${2 * p} − ${k}) / ${stride}⌋ + 1`}</text>
              <text x={tX} y={oY + 80} opacity={0.8}>{`= ${m}`}</text>
              <text x={tX} y={oY + 112} opacity={0.6}>
                {showWindow ? `position ${q + 1} of ${m * m}` : s === 0 ? "ready" : "done"}
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
