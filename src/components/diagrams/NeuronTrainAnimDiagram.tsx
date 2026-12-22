"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Lesson 6: gradient descent on 8 students (hours studied, hours slept; 1 = passed), from the lesson's
// starting neuron w = (0.8, −0.4), b = −0.5, with learning rate 0.5 and the mean cross-entropy loss.
const X: [number, number][] = [
  [2, 1],
  [0.5, 3],
  [3, 2],
  [4, 1.5],
  [1, 1],
  [1, 2],
  [2.5, 3],
  [1.5, 0.5],
];
const Y = [1, 0, 1, 1, 0, 0, 1, 0];
const LR = 0.5;
const EPOCHS = [0, 1, 5, 20, 50, 100, 300];
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

type Snap = { epoch: number; w: [number, number]; b: number; loss: number; correct: number; wrong: boolean[] };
const snaps: Snap[] = (() => {
  let w: [number, number] = [0.8, -0.4];
  let b = -0.5;
  const out: Snap[] = [];
  for (let ep = 0; ep <= EPOCHS[EPOCHS.length - 1]; ep++) {
    if (EPOCHS.includes(ep)) {
      let loss = 0;
      const wrong = X.map((x, i) => {
        const p = sigmoid(w[0] * x[0] + w[1] * x[1] + b);
        loss -= Y[i] * Math.log(p) + (1 - Y[i]) * Math.log(1 - p);
        return (p > 0.5 ? 1 : 0) !== Y[i];
      });
      out.push({ epoch: ep, w: [w[0], w[1]], b, loss: loss / X.length, correct: wrong.filter((v) => !v).length, wrong });
    }
    const g = [0, 0, 0];
    X.forEach((x, i) => {
      const e = sigmoid(w[0] * x[0] + w[1] * x[1] + b) - Y[i];
      g[0] += e * x[0];
      g[1] += e * x[1];
      g[2] += e;
    });
    w = [w[0] - (LR * g[0]) / X.length, w[1] - (LR * g[1]) / X.length];
    b -= (LR * g[2]) / X.length;
  }
  return out;
})();

const r2 = (v: number) => Math.round(v * 100) / 100;
const fmt = (v: number, d = 2) => {
  const s = String(Number(v.toFixed(d)));
  return s === "-0" ? "0" : s.replace("-", "\u2212");
};

const say = (s: Snap, i: number): string => {
  const head = `Epoch ${s.epoch}: w = (${fmt(s.w[0])}, ${fmt(s.w[1])}), b = ${fmt(s.b)}, loss ${fmt(s.loss, 3)}, ${s.correct} of 8 right.`;
  const p = sigmoid(s.w[0] * 1.5 + s.w[1] * 0.5 + s.b);
  return [
    `${head} The starting neuron from the code above. The student at (1.5, 0.5) failed, but the neuron says pass with ${fmt(p)}.`,
    `${head} Every student pulls on the line in proportion to the error p − y, and the line turns a little.`,
    `${head} w₁ for hours studied grows: in this data, students who studied more passed.`,
    `${head} The bias drops, so the neuron needs more evidence before it says pass.`,
    `${head} The line closes in on the student at (1.5, 0.5): its output fell to ${fmt(p)}.`,
    `${head} That student crossed the line between epochs 70 and 80. All 8 are on the right side.`,
    `${head} Training goes on making the outputs more confident: the student at (1.5, 0.5) now gets ${fmt(p)}.`,
  ][i];
};
const steps: AnimStep[] = snaps.map((s, i) => ({ label: say(s, i), ms: 3000 }));

const CYAN = "#22d3ee";
const VIOLET = "#7c5cff";
const PINK = "#f472b6";

// x₁ from −0.25 to 5, x₂ from −0.25 to 3.75, 56 px per unit.
const U = 56;
const P = { left: 40, top: 12, w: 5.25 * U, h: 4 * U };
const px = (x: number) => r2(P.left + (x + 0.25) * U);
const py = (y: number) => r2(P.top + P.h - (y + 0.25) * U);
const L = 500;

function line(s: Snap) {
  const n2 = s.w[0] ** 2 + s.w[1] ** 2;
  const k = -s.b / n2;
  return { x: px(s.w[0] * k), y: py(s.w[1] * k), theta: r2((Math.atan2(s.w[0], s.w[1]) * 180) / Math.PI) };
}

/** Gradient descent moves the boundary of one neuron until it separates 8 students who passed or failed. */
export function NeuronTrainAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Gradient descent moves the line"
      size="md"
      steps={steps}
      ariaLabel={`Animation of a neuron trained on 8 students, plotted by hours studied and hours slept. At epoch 0 the line misclassifies one student and the loss is ${fmt(snaps[0].loss, 3)}. Over the epochs the line turns until, at epoch 100, all 8 are classified correctly with loss ${fmt(snaps[5].loss, 3)}. At epoch 300 the loss is ${fmt(snaps[6].loss, 3)}.`}
      caption="Filled cyan dots passed, violet dots failed. A pink ring marks a student on the wrong side of the dashed line. Learning rate 0.5, all 8 students in every step."
    >
      {(step) => {
        const s = snaps[step];
        const g = line(s);
        return (
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 sm:flex-row sm:items-start">
          <svg viewBox="0 0 340 280" className="h-auto w-full max-w-[24rem] shrink-0">
            <defs>
              <clipPath id="nt-clip">
                <rect x={P.left} y={P.top} width={P.w} height={P.h} />
              </clipPath>
            </defs>
            <g clipPath="url(#nt-clip)">
              <g style={{ transform: `translate(${g.x}px, ${g.y}px) rotate(${g.theta}deg)`, transformOrigin: "center" }}>
                <rect x={-L} y={-L} width={2 * L} height={L} fill={CYAN} fillOpacity={0.16} />
                <rect x={-L} y={0} width={2 * L} height={L} fill={VIOLET} fillOpacity={0.12} />
                <line x1={-L} x2={L} y1={0} y2={0} stroke="currentColor" strokeWidth={2.2} strokeDasharray="7 5" />
              </g>
            </g>
            <rect x={P.left} y={P.top} width={P.w} height={P.h} fill="none" stroke="currentColor" strokeOpacity={0.4} />
            <g fontSize={12} fill="currentColor" opacity={0.7} textAnchor="middle">
              {[0, 1, 2, 3, 4, 5].map((v) => (
                <text key={v} x={px(v)} y={P.top + P.h + 15}>
                  {v}
                </text>
              ))}
              {[0, 1, 2, 3].map((v) => (
                <text key={v} x={P.left - 12} y={py(v) + 4}>
                  {v}
                </text>
              ))}
            </g>
            <text x={P.left + P.w / 2} y={P.top + P.h + 32} fontSize={13} fill="currentColor" textAnchor="middle">
              x₁: hours studied
            </text>
            <text x={12} y={P.top + P.h / 2} fontSize={13} fill="currentColor" textAnchor="middle" style={{ transform: "rotate(-90deg)", transformOrigin: "center" }}>
              x₂: hours slept
            </text>

            {X.map((x, i) => (
              <g key={i}>
                <circle cx={px(x[0])} cy={py(x[1])} r={13} fill="none" stroke={PINK} strokeWidth={3} opacity={s.wrong[i] ? 1 : 0} />
                <circle cx={px(x[0])} cy={py(x[1])} r={7.5} fill={Y[i] ? CYAN : VIOLET} stroke="currentColor" strokeWidth={1.2} />
              </g>
            ))}

          </svg>
          <div className="grid w-full grid-cols-2 gap-x-4 gap-y-2 text-sm sm:w-44 sm:grid-cols-1 sm:pt-3">
            <div>
              <div className="text-lg font-bold">{`epoch ${s.epoch}`}</div>
              <div>{`right: ${s.correct} of 8`}</div>
            </div>
            <div>
              <div>{`w₁ = ${fmt(s.w[0])}`}</div>
              <div>{`w₂ = ${fmt(s.w[1])}`}</div>
              <div>{`b = ${fmt(s.b)}`}</div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <div>{`loss = ${fmt(s.loss, 3)}`}</div>
              <svg viewBox="0 0 150 10" className="mt-1 h-2.5 w-full max-w-[150px]" aria-hidden>
                <rect x={0} y={0} width={150} height={10} rx={3} fill="currentColor" fillOpacity={0.12} />
                <rect x={0} y={0} width={150} height={10} rx={3} fill={PINK} fillOpacity={0.7} style={{ transform: `scaleX(${r2(s.loss / snaps[0].loss)})`, transformOrigin: "left center" }} />
              </svg>
            </div>
          </div>
          </div>
        );
      }}
    </AnimatedDiagram>
  );
}
