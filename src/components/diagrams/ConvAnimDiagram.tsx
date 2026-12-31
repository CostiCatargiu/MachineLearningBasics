"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const input = [
  [1, 1, 1, 3, 3, 3],
  [0, 1, 1, 3, 2, 3],
  [1, 0, 1, 2, 3, 3],
  [1, 1, 0, 3, 3, 2],
  [0, 1, 1, 3, 3, 3],
  [1, 0, 1, 2, 3, 3],
];
const kernel = [
  [-1, 0, 1],
  [-1, 0, 1],
  [-1, 0, 1],
];
const n = 6;
const k = 3;
const m = n - k + 1;
const output = Array.from({ length: m }, (_, i) =>
  Array.from({ length: m }, (_, j) => kernel.reduce((s, row, a) => s + row.reduce((t, kv, b) => t + input[i + a][j + b] * kv, 0), 0)),
);
const positions = Array.from({ length: m * m }, (_, p) => [Math.floor(p / m), p % m] as const);
const minus = (v: number) => (v < 0 ? `−${-v}` : `${v}`);

const steps: AnimStep[] = positions.map(([i, j]) => {
  const left = input[i][j] + input[i + 1][j] + input[i + 2][j];
  const right = input[i][j + 2] + input[i + 1][j + 2] + input[i + 2][j + 2];
  return {
    label: (
      <>
        Window at row {i + 1}, column {j + 1}: right column {right} minus left column {left} gives{" "}
        <b className="text-foreground">{minus(output[i][j])}</b>
        {i === 0 && j === 2 ? ". The window sits on the edge between dark and bright, so the value is large." : "."}
      </>
    ),
    ms: i === 0 && j < 3 ? 2200 : 1300,
  };
});

const C = 40;
const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";
const CYAN = "#22d3ee";

/** The convolution window sliding over all 16 positions, filling the feature map as it goes. */
export function ConvAnimDiagram() {
  const inX = 20;
  const inY = 46;
  const kX = 330;
  const kY = inY + C * 1.5;
  const oX = 530;
  const oY = inY + C;
  return (
    <AnimatedDiagram
      phoneScroll
      title="The window slides over the image"
      steps={steps}
      ariaLabel="Animation: a 3 by 3 vertical-edge kernel slides over a 6 by 6 image, one pixel at a time. At each of the 16 positions it multiplies and adds the 9 overlapping numbers and writes the sum into the 4 by 4 feature map. The largest values appear where the image changes from dark to bright."
      caption="The same 9 weights are used at every position. Large values mark where the image changes from dark (left) to bright (right)."
    >
      {(s) => {
        const [wi, wj] = positions[s];
        return (
          <svg viewBox="0 0 830 310" className="mx-auto h-auto w-full max-w-4xl">
            <g fontSize={14} fontWeight={600} fill="currentColor" textAnchor="middle">
              <text x={inX + (n * C) / 2} y={inY - 16}>{`Input (${n} × ${n})`}</text>
              <text x={kX + (k * C) / 2} y={kY - 16}>Kernel</text>
              <text x={oX + (m * C) / 2} y={oY - 16}>{`Feature map (${m} × ${m})`}</text>
            </g>

            {input.map((row, i) =>
              row.map((v, j) => {
                const on = i >= wi && i < wi + k && j >= wj && j < wj + k;
                return (
                  <g key={`i${i}-${j}`}>
                    <rect x={inX + j * C} y={inY + i * C} width={C} height={C} fill={on ? VIOLET : "currentColor"} fillOpacity={on ? 0.28 : v / 3 * 0.18 + 0.03} stroke="currentColor" strokeOpacity={0.25} />
                    <text x={inX + j * C + C / 2} y={inY + i * C + C / 2 + 5} textAnchor="middle" fontSize={14} fill="currentColor" opacity={on ? 1 : 0.7}>
                      {v}
                    </text>
                  </g>
                );
              }),
            )}
            <rect
              x={inX}
              y={inY}
              width={k * C}
              height={k * C}
              rx={4}
              fill="none"
              stroke={VIOLET}
              strokeWidth={3.5}
              style={{ transform: `translate(${wj * C}px, ${wi * C}px)` }}
            />

            <text x={(inX + n * C + kX) / 2} y={kY + (k * C) / 2 + 9} textAnchor="middle" fontSize={26} fill="currentColor" opacity={0.6}>
              ∗
            </text>
            {kernel.map((row, i) =>
              row.map((v, j) => (
                <g key={`k${i}-${j}`}>
                  <rect x={kX + j * C} y={kY + i * C} width={C} height={C} fill={AMBER} fillOpacity={0.14} stroke={AMBER} strokeOpacity={0.6} />
                  <text x={kX + j * C + C / 2} y={kY + i * C + C / 2 + 5} textAnchor="middle" fontSize={14} fill="currentColor">
                    {minus(v)}
                  </text>
                </g>
              )),
            )}
            <text x={(kX + k * C + oX) / 2} y={kY + (k * C) / 2 + 9} textAnchor="middle" fontSize={26} fill="currentColor" opacity={0.6}>
              →
            </text>

            {output.map((row, i) =>
              row.map((v, j) => {
                const p = i * m + j;
                const done = p <= s;
                const now = p === s;
                const strength = Math.min(1, Math.abs(v) / 6);
                return (
                  <g key={`o${i}-${j}`}>
                    <rect
                      x={oX + j * C}
                      y={oY + i * C}
                      width={C}
                      height={C}
                      fill={now ? VIOLET : CYAN}
                      fillOpacity={done ? (now ? 0.35 : 0.08 + strength * 0.4) : 0}
                      stroke="currentColor"
                      strokeOpacity={0.25}
                    />
                    <text x={oX + j * C + C / 2} y={oY + i * C + C / 2 + 5} textAnchor="middle" fontSize={14} fontWeight={now ? 700 : 400} fill="currentColor" opacity={done ? 1 : 0}>
                      {minus(v)}
                    </text>
                  </g>
                );
              }),
            )}
            <rect x={oX} y={oY} width={C} height={C} rx={3} fill="none" stroke={VIOLET} strokeWidth={3} style={{ transform: `translate(${wj * C}px, ${wi * C}px)` }} />

            <g fontSize={13} fill="currentColor">
              <text x={oX + m * C + 24} y={oY + 30} fontWeight={600}>
                Output size
              </text>
              <text x={oX + m * C + 24} y={oY + 56} opacity={0.8}>
                n − k + 1
              </text>
              <text x={oX + m * C + 24} y={oY + 78} opacity={0.8}>{`= ${n} − ${k} + 1 = ${m}`}</text>
              <text x={oX + m * C + 24} y={oY + 112} opacity={0.6}>
                {`position ${s + 1} of ${m * m}`}
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
