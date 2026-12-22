"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// make_pipeline(StandardScaler(), LogisticRegression()) on one feature, values checked in scikit-learn:
// train x = [2, 4, 6, 8], y = [0, 0, 1, 1]: mean 5, std 2.24, z = [-1.34, -0.45, 0.45, 1.34], w = 0.94, b = 0.
// test x = [3, 4.5, 6, 7]: z = [-0.89, -0.22, 0.45, 0.89], p = [0.30, 0.45, 0.60, 0.70], predictions [0, 0, 1, 1],
// true labels [0, 1, 1, 1], score 3 / 4 = 0.75.
const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

const steps: AnimStep[] = [
  { label: "A pipeline is two estimators in one: StandardScaler, then LogisticRegression. You call fit, predict and score on the whole thing.", ms: 3000 },
  { label: "model.fit(X_train, y_train): four training rows with one feature, x = 2, 4, 6, 8, and labels 0, 0, 1, 1.", ms: 2600 },
  { label: "The scaler's fit learns the mean (5) and the standard deviation (2.24) of the training rows, and nothing else.", ms: 2800 },
  { label: "It transforms them: (2 − 5) / 2.24 = −1.34, and so on. The scaled values go to the next step.", ms: 2800 },
  { label: "The model's fit learns a weight w = 0.94 and a bias b = 0 from the scaled values. fit is done.", ms: 2800 },
  { label: "model.predict(X_test): four new rows, x = 3, 4.5, 6, 7.", ms: 2400 },
  { label: "The scaler reuses its stored mean 5 and std 2.24. It does not learn again from the test rows.", ms: 3000 },
  { label: "The model turns the scaled values into probabilities 0.30, 0.45, 0.60, 0.70. At 0.5 or more it says 1: predictions 0, 0, 1, 1.", ms: 3200 },
  { label: "model.score(X_test, y_test) compares with the true labels 0, 1, 1, 1: 3 of 4 right, accuracy 0.75.", ms: 3400 },
];

type Line = { t: string; show: boolean; strong?: boolean };
type BoxSpec = { color: string; on: boolean; title: string; lines: Line[] };

// The six boxes: [fit or predict][input, scaler, model].
function boxes(s: number): BoxSpec[][] {
  return [
    [
      { color: VIOLET, on: s <= 4, title: "fit(X_train, y)", lines: [{ t: "x: 2, 4, 6, 8", show: s >= 1 }, { t: "y: 0, 0, 1, 1", show: s >= 1 }] },
      {
        color: CYAN,
        on: s === 0 || s === 2 || s === 3,
        title: "scaler learns",
        lines: [
          { t: "mean 5, std 2.24", show: s >= 2, strong: true },
          { t: "−1.34, −0.45, 0.45, 1.34", show: s >= 3 },
        ],
      },
      { color: PINK, on: s === 0 || s === 4, title: "model learns", lines: [{ t: "w = 0.94, b = 0", show: s >= 4, strong: true }] },
    ],
    [
      { color: VIOLET, on: s === 0 || s >= 5, title: "predict(X_test)", lines: [{ t: "x: 3, 4.5, 6, 7", show: s >= 5 }] },
      { color: CYAN, on: s === 0 || s === 6, title: "uses mean 5, std 2.24", lines: [{ t: "−0.89, −0.22, 0.45, 0.89", show: s >= 6 }] },
      {
        color: PINK,
        on: s === 0 || s === 7,
        title: "uses w = 0.94, b = 0",
        lines: [
          { t: "p: 0.30, 0.45, 0.60, 0.70", show: s >= 7 },
          { t: "predicts 0, 0, 1, 1", show: s >= 7, strong: true },
        ],
      },
    ],
  ];
}

const H = 96;

function Box({ x, y, w, b }: { x: number; y: number; w: number; b: BoxSpec }) {
  return (
    <g opacity={b.on ? 1 : 0.35}>
      <rect x={x} y={y} width={w} height={H} rx={10} fill={b.color} fillOpacity={b.on ? 0.18 : 0.06} stroke={b.color} strokeWidth={b.on ? 2.2 : 1.2} />
      <text x={x + 10} y={y + 22} fill="currentColor" fontSize={14} fontWeight={700}>
        {b.title}
      </text>
      {b.lines.map((l, i) => (
        <text key={i} x={x + 10} y={y + 46 + i * 22} fill="currentColor" fontSize={14} fontWeight={l.strong ? 700 : 400} opacity={l.show ? 1 : 0}>
          {l.t}
        </text>
      ))}
    </g>
  );
}

function Arrow({ x1, y1, x2, y2, on, color = "currentColor", dashed = false }: { x1: number; y1: number; x2: number; y2: number; on: boolean; color?: string; dashed?: boolean }) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const bx = Math.round((x2 - ux * 8) * 100) / 100;
  const by = Math.round((y2 - uy * 8) * 100) / 100;
  return (
    <g opacity={on ? 0.95 : dashed ? 0 : 0.25}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={dashed ? 2.5 : 2} strokeDasharray={dashed ? "5 4" : undefined} />
      <path d={`M${bx - uy * 5} ${by + ux * 5} L${x2} ${y2} L${bx + uy * 5} ${by - ux * 5} Z`} fill={color} />
    </g>
  );
}

function Wide({ s }: { s: number }) {
  const B = boxes(s);
  const COL = [8, 186, 412];
  const W = [148, 200, 200];
  const ROW = [44, 176];
  return (
    <svg viewBox="0 0 620 336" className="mx-auto hidden h-auto w-full max-w-4xl sm:block">
      <text x={COL[1]} y={24} fill="currentColor" fontSize={15} fontWeight={700} opacity={0.85}>
        step 1: StandardScaler
      </text>
      <text x={COL[2]} y={24} fill="currentColor" fontSize={15} fontWeight={700} opacity={0.85}>
        step 2: LogisticRegression
      </text>
      {B.map((row, r) =>
        row.map((b, k) => <Box key={`${r}${k}`} x={COL[k]} y={ROW[r]} w={W[k]} b={b} />),
      )}
      <Arrow x1={COL[0] + W[0] + 2} y1={ROW[0] + H / 2} x2={COL[1] - 2} y2={ROW[0] + H / 2} on={s >= 2 && s <= 4} />
      <Arrow x1={COL[1] + W[1] + 2} y1={ROW[0] + H / 2} x2={COL[2] - 2} y2={ROW[0] + H / 2} on={s >= 3 && s <= 4} />
      <Arrow x1={COL[0] + W[0] + 2} y1={ROW[1] + H / 2} x2={COL[1] - 2} y2={ROW[1] + H / 2} on={s >= 6} />
      <Arrow x1={COL[1] + W[1] + 2} y1={ROW[1] + H / 2} x2={COL[2] - 2} y2={ROW[1] + H / 2} on={s >= 7} />
      {[1, 2].map((k) => (
        <g key={k}>
          <Arrow x1={COL[k] + W[k] / 2} y1={ROW[0] + H + 2} x2={COL[k] + W[k] / 2} y2={ROW[1] - 2} on={s === 5 + k} color={AMBER} dashed />
          <text x={COL[k] + W[k] / 2 + 8} y={(ROW[0] + H + ROW[1]) / 2 + 5} fill={AMBER} fontSize={13} fontWeight={700} opacity={s === 5 + k ? 1 : 0}>
            reused, not refitted
          </text>
        </g>
      ))}
      <g opacity={s === 8 ? 1 : 0}>
        <rect x={COL[0]} y={ROW[1] + H + 14} width={COL[2] + W[2] - COL[0]} height={34} rx={8} fill={GREEN} fillOpacity={0.16} stroke={GREEN} strokeWidth={2} />
        <text x={COL[0] + 12} y={ROW[1] + H + 36} fill="currentColor" fontSize={14} fontWeight={700}>
          score: predicted 0, 0, 1, 1, true 0, 1, 1, 1 → 3 of 4 right = 0.75
        </text>
      </g>
    </svg>
  );
}

// Phones: fit on the left, predict on the right, the three stages stacked downwards.
function Narrow({ s }: { s: number }) {
  const B = boxes(s);
  const COL = [4, 212];
  const W = 192;
  const ROW = [30, 158, 286];
  return (
    <svg viewBox="0 0 408 460" className="mx-auto block h-auto w-full max-w-md sm:hidden">
      <text x={COL[0]} y={20} fill="currentColor" fontSize={15} fontWeight={700} opacity={0.85}>
        fit
      </text>
      <text x={COL[1]} y={20} fill="currentColor" fontSize={15} fontWeight={700} opacity={0.85}>
        predict and score
      </text>
      {B.map((col, c) =>
        col.map((b, k) => <Box key={`${c}${k}`} x={COL[c]} y={ROW[k]} w={W} b={b} />),
      )}
      <Arrow x1={COL[0] + W / 2} y1={ROW[0] + H + 2} x2={COL[0] + W / 2} y2={ROW[1] - 2} on={s >= 2 && s <= 4} />
      <Arrow x1={COL[0] + W / 2} y1={ROW[1] + H + 2} x2={COL[0] + W / 2} y2={ROW[2] - 2} on={s >= 3 && s <= 4} />
      <Arrow x1={COL[1] + W / 2} y1={ROW[0] + H + 2} x2={COL[1] + W / 2} y2={ROW[1] - 2} on={s >= 6} />
      <Arrow x1={COL[1] + W / 2} y1={ROW[1] + H + 2} x2={COL[1] + W / 2} y2={ROW[2] - 2} on={s >= 7} />
      {[1, 2].map((k) => (
        <g key={k}>
          <Arrow x1={COL[0] + W - 30} y1={ROW[k] + H + 24} x2={COL[1] + 30} y2={ROW[k] + H + 24} on={s === 5 + k} color={AMBER} dashed />
          <text x={204} y={ROW[k] + H + 14} textAnchor="middle" fill={AMBER} fontSize={13} fontWeight={700} opacity={s === 5 + k ? 1 : 0}>
            reused, not refitted
          </text>
        </g>
      ))}
      <g opacity={s === 8 ? 1 : 0}>
        <rect x={COL[0]} y={ROW[2] + H + 14} width={COL[1] + W - COL[0]} height={52} rx={8} fill={GREEN} fillOpacity={0.16} stroke={GREEN} strokeWidth={2} />
        <text x={COL[0] + 12} y={ROW[2] + H + 36} fill="currentColor" fontSize={14} fontWeight={700}>
          score: predicted 0, 0, 1, 1, true 0, 1, 1, 1
        </text>
        <text x={COL[0] + 12} y={ROW[2] + H + 56} fill="currentColor" fontSize={14} fontWeight={700}>
          → 3 of 4 right = 0.75
        </text>
      </g>
    </svg>
  );
}

/** The fit, predict and score cycle of a scikit-learn pipeline, with every number. */
export function PipelineFlowAnimDiagram() {
  return (
    <AnimatedDiagram
      title="fit, predict and score through a pipeline"
      steps={steps}
      ariaLabel="Animation of make_pipeline(StandardScaler(), LogisticRegression()). Fit: training values 2, 4, 6, 8 with labels 0, 0, 1, 1; the scaler learns mean 5 and standard deviation 2.24 and gives -1.34, -0.45, 0.45, 1.34; the model learns w 0.94 and b 0. Predict: test values 3, 4.5, 6, 7 are scaled with the stored mean and standard deviation to -0.89, -0.22, 0.45, 0.89; the model gives probabilities 0.30, 0.45, 0.60, 0.70 and predictions 0, 0, 1, 1. Score: against the true labels 0, 1, 1, 1, 3 of 4 are right, 0.75."
      caption="fit learns in every step, from the training rows only. predict and score reuse what fit learned."
    >
      {(s) => (
        <>
          <Wide s={s} />
          <Narrow s={s} />
        </>
      )}
    </AnimatedDiagram>
  );
}
