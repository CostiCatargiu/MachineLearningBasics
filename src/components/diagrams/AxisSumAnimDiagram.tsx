"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// A = [[1, 2, 3], [4, 5, 6]], shape (2, 3). A.sum(axis=0) = [5, 7, 9]; A.sum(axis=1) = [6, 15].
const A = [
  [1, 2, 3],
  [4, 5, 6],
];
const COL_SUM = [0, 1, 2].map((j) => A[0][j] + A[1][j]);
const ROW_SUM = A.map((r) => r.reduce((s, v) => s + v, 0));
const AMBER = "#fbbf24";
const CYAN = "#22d3ee";

const steps: AnimStep[] = [
  { label: "A has shape (2, 3): 2 rows along axis 0 and 3 columns along axis 1.", ms: 2600 },
  { label: `A.sum(axis=0) collapses axis 0, the rows. It goes down column 0: 1 + 4 = ${COL_SUM[0]}.`, ms: 2600 },
  { label: `Down column 1: 2 + 5 = ${COL_SUM[1]}.` },
  { label: `Down column 2: 3 + 6 = ${COL_SUM[2]}. The result is [5, 7, 9], shape (3,): one number per column.`, ms: 3000 },
  { label: `A.sum(axis=1) collapses axis 1, the columns. It goes across row 0: 1 + 2 + 3 = ${ROW_SUM[0]}.`, ms: 2600 },
  { label: `Across row 1: 4 + 5 + 6 = ${ROW_SUM[1]}. The result is [6, 15], shape (2,): one number per row.`, ms: 3000 },
  { label: "The rule: the axis you name disappears. (2, 3) with axis=0 gives (3,); with axis=1 it gives (2,).", ms: 3400 },
];

const X0 = 64;
const Y0 = 58;
const CW = 58;
const CH = 46;
const RES_Y = Y0 + 2 * CH + 34;
const RES_X = X0 + 3 * CW + 40;

/** Summing a 2 x 3 array along axis 0 and along axis 1, cell by cell. */
export function AxisSumAnimDiagram() {
  return (
    <AnimatedDiagram
      title="axis=0 or axis=1?"
      size="md"
      steps={steps}
      ariaLabel="Animation: the array [[1, 2, 3], [4, 5, 6]] of shape (2, 3). Summing with axis=0 goes down each column and gives [5, 7, 9], shape (3,). Summing with axis=1 goes across each row and gives [6, 15], shape (2,). The named axis disappears."
      caption="The axis you name is the one that gets used up. Its length disappears from the shape."
    >
      {(s) => {
        const colOn = (j: number) => s >= 1 && s <= 3 && j === s - 1;
        const colDone = (j: number) => s >= 1 && s <= 3 ? j <= s - 1 : s >= 6;
        const rowOn = (i: number) => s >= 4 && s <= 5 && i === s - 4;
        const rowDone = (i: number) => s >= 4 && s <= 5 ? i <= s - 4 : s >= 6;
        return (
          <svg viewBox="0 0 556 250" className="mx-auto h-auto w-full max-w-[36rem]">
            <text x={X0} y={22} fill="currentColor" fontSize={16} fontWeight={700}>
              A, shape (2, 3)
            </text>
            <text x={X0 + 1.5 * CW} y={Y0 - 10} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight={600}>
              axis 1 →
            </text>
            <text x={X0 - 8} y={Y0 + CH - 8} textAnchor="end" fill={AMBER} fontSize={13} fontWeight={600}>
              <tspan x={X0 - 8}>axis 0</tspan>
              <tspan x={X0 - 22} dy={18}>↓</tspan>
            </text>
            {A.map((row, i) =>
              row.map((v, j) => {
                const hiCol = colOn(j);
                const hiRow = rowOn(i);
                const color = hiCol ? AMBER : hiRow ? CYAN : "currentColor";
                return (
                  <g key={`${i}-${j}`}>
                    <rect
                      x={X0 + j * CW}
                      y={Y0 + i * CH}
                      width={CW - 6}
                      height={CH - 6}
                      rx={6}
                      fill={color}
                      fillOpacity={hiCol || hiRow ? 0.3 : 0.06}
                      stroke={color}
                      strokeOpacity={hiCol || hiRow ? 1 : 0.3}
                      strokeWidth={hiCol || hiRow ? 2.5 : 1}
                    />
                    <text x={X0 + j * CW + (CW - 6) / 2} y={Y0 + i * CH + 26} textAnchor="middle" fill="currentColor" fontSize={17} fontWeight={600}>
                      {v}
                    </text>
                  </g>
                );
              }),
            )}

            {/* axis=0: results under the columns */}
            {COL_SUM.map((v, j) => (
              <g key={j} opacity={colDone(j) ? 1 : 0}>
                <line x1={X0 + j * CW + (CW - 6) / 2} y1={Y0 + 2 * CH - 2} x2={X0 + j * CW + (CW - 6) / 2} y2={RES_Y - 4} stroke={AMBER} strokeWidth={2} strokeDasharray="4 3" />
                <rect x={X0 + j * CW} y={RES_Y} width={CW - 6} height={CH - 6} rx={6} fill={AMBER} fillOpacity={0.22} stroke={AMBER} strokeWidth={2} />
                <text x={X0 + j * CW + (CW - 6) / 2} y={RES_Y + 26} textAnchor="middle" fill="currentColor" fontSize={17} fontWeight={700}>
                  {v}
                </text>
              </g>
            ))}
            <text x={X0} y={RES_Y + CH + 16} fill={AMBER} fontSize={14} fontWeight={700} opacity={s === 3 || s >= 6 ? 1 : 0}>
              sum(axis=0) → shape (3,)
            </text>

            {/* axis=1: results right of the rows */}
            {ROW_SUM.map((v, i) => (
              <g key={i} opacity={rowDone(i) ? 1 : 0}>
                <line x1={X0 + 3 * CW - 4} y1={Y0 + i * CH + 20} x2={RES_X - 4} y2={Y0 + i * CH + 20} stroke={CYAN} strokeWidth={2} strokeDasharray="4 3" />
                <rect x={RES_X} y={Y0 + i * CH} width={CW - 6} height={CH - 6} rx={6} fill={CYAN} fillOpacity={0.22} stroke={CYAN} strokeWidth={2} />
                <text x={RES_X + (CW - 6) / 2} y={Y0 + i * CH + 26} textAnchor="middle" fill="currentColor" fontSize={17} fontWeight={700}>
                  {v}
                </text>
              </g>
            ))}
            <text x={RES_X} y={Y0 + 2 * CH + 12} fill={CYAN} fontSize={14} fontWeight={700} opacity={s === 5 || s >= 6 ? 1 : 0}>
              <tspan x={RES_X}>sum(axis=1)</tspan>
              <tspan x={RES_X} dy={18}>→ shape (2,)</tspan>
            </text>

            {/* the rule */}
            <g opacity={s >= 6 ? 1 : 0}>
              <rect x={RES_X + 82} y={Y0 - 4} width={184} height={108} rx={10} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.3} />
              <text x={RES_X + 94} y={Y0 + 20} fill="currentColor" fontSize={14} fontWeight={700}>
                the named axis goes
              </text>
              <text x={RES_X + 94} y={Y0 + 46} fill="currentColor" fontSize={14}>
                <tspan fill={AMBER} fontWeight={700}>axis=0</tspan>: (2, 3) → (3,)
              </text>
              <text x={RES_X + 94} y={Y0 + 70} fill="currentColor" fontSize={14}>
                <tspan fill={CYAN} fontWeight={700}>axis=1</tspan>: (2, 3) → (2,)
              </text>
              <text x={RES_X + 94} y={Y0 + 94} fill="currentColor" fontSize={13} opacity={0.75}>
                mean, max, min: the same
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
