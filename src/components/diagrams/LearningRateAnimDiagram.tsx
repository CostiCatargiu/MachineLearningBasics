"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The loss of the lesson's worked example: L(w) = (w − 3)², L′(w) = 2(w − 3), start at w = 0.
const L = (w: number) => (w - 3) ** 2;
const dL = (w: number) => 2 * (w - 3);
const W0 = 0;
const N_STEPS = 6;

const RATES = [
  { eta: 0.05, name: "too small", color: "#22d3ee" },
  { eta: 0.4, name: "good", color: "#34d399" },
  { eta: 1.05, name: "too large", color: "#f472b6" },
];

const paths = RATES.map(({ eta }) => {
  const ws = [W0];
  for (let t = 0; t < N_STEPS; t++) ws.push(ws[t] - eta * dL(ws[t]));
  return ws;
});

const fmt = (v: number, d = 2) => {
  const s = v.toFixed(d);
  return (Number(s) === 0 ? (0).toFixed(d) : s).replace("-", "\u2212");
};
const list = (t: number) => paths.map((p) => fmt(p[t])).join(", ");

const steps: AnimStep[] = [
  { label: `All three start at w = ${W0}, where L = ${fmt(L(W0))} and the slope is ${fmt(dL(W0), 0)}. Only the learning rate η differs.`, ms: 3000 },
  {
    label: `Step 1, w − η · (−6): η = 0.05 moves only to ${fmt(paths[0][1])}, η = 0.4 to ${fmt(paths[1][1])}, and η = 1.05 jumps past 3 to ${fmt(paths[2][1])}, where L = ${fmt(L(paths[2][1]))} is higher than at the start.`,
    ms: 4200,
  },
  { label: `Step 2: w is ${list(2)}. The large rate lands on the left side again, farther from 3 than before.`, ms: 3200 },
  ...Array.from({ length: N_STEPS - 3 }, (_, i) => ({ label: `Step ${i + 3}: w is ${list(i + 3)}.` })),
  { label: `Step ${N_STEPS}: w is ${list(N_STEPS)}.` },
  {
    label: `After ${N_STEPS} steps the loss is ${paths.map((p, i) => `${fmt(L(p[N_STEPS]))} for η = ${RATES[i].eta}`).join(", ")}. Each step multiplies the distance to 3 by 1 − 2η: ${RATES.map((r) => fmt(1 - 2 * r.eta, 1)).join(", ")}.`,
    ms: 4600,
  },
];

const r2 = (v: number) => Math.round(v * 100) / 100;
const W_LO = -2.5;
const W_HI = 8.5;
const L_MAX = 30;
const px = (w: number) => r2(12 + ((w - W_LO) / (W_HI - W_LO)) * 216);
const py = (l: number) => r2(196 - (l / L_MAX) * 140);
const curve = `M${Array.from({ length: 81 }, (_, k) => {
  const w = 3 - Math.sqrt(L_MAX) + (k / 80) * 2 * Math.sqrt(L_MAX);
  return `${px(w)},${py(L(w))}`;
}).join(" L")}`;

/** Three learning rates on the same loss, step by step: too small creeps, a good one lands, too large overshoots further every step. */
export function LearningRateAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Three learning rates, step by step"
      steps={steps}
      ariaLabel={`Animation: three copies of the loss curve L of w equals w minus 3 squared, each with a ball starting at w = 0. With learning rate 0.05 the ball creeps: ${paths[0].map((v) => fmt(v)).join(", ")}. With 0.4 it almost lands at once: ${paths[1].map((v) => fmt(v)).join(", ")}. With 1.05 it jumps from side to side, farther each time: ${paths[2].map((v) => fmt(v)).join(", ")}.`}
      caption="Same loss, same start, same rule w ← w − η · L′(w). Only the step size η differs."
    >
      {(s) => {
        const t = Math.min(s, N_STEPS);
        return (
          <div className="grid gap-3 sm:grid-cols-3">
            {RATES.map((r, i) => {
              const ws = paths[i];
              const w = ws[t];
              const inView = w >= W_LO && w <= W_HI;
              return (
                <svg key={r.eta} viewBox="0 0 240 226" className="mx-auto h-auto w-full max-w-[12.5rem] sm:max-w-[18rem]">
                  <text x={120} y={20} textAnchor="middle" fill={r.color} fontSize={17} fontWeight={700}>
                    {`η = ${r.eta}, ${r.name}`}
                  </text>
                  <text x={120} y={42} textAnchor="middle" fill="currentColor" fontSize={15}>
                    {`w = ${fmt(w)}   L = ${fmt(L(w))}`}
                  </text>
                  <line x1={8} x2={232} y1={py(0)} y2={py(0)} stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.5} />
                  {[0, 3, 6].map((v) => (
                    <text key={v} x={px(v)} y={py(0) + 20} textAnchor="middle" fill="currentColor" fontSize={14} opacity={v === 3 ? 0.95 : 0.65} fontWeight={v === 3 ? 700 : 400}>
                      {v}
                    </text>
                  ))}
                  <path d={curve} fill="none" stroke="#7c5cff" strokeWidth={2.5} />
                  {ws.slice(0, t).map((a, k) => {
                    const b = ws[k + 1];
                    return (
                      <g key={k}>
                        <line x1={px(a)} y1={py(L(a))} x2={px(b)} y2={py(L(b))} stroke={r.color} strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="4 3" />
                        <circle cx={px(a)} cy={py(L(a))} r={3.5} fill={r.color} fillOpacity={0.5} />
                      </g>
                    );
                  })}
                  <circle
                    cx={0}
                    cy={0}
                    r={7}
                    fill={r.color}
                    stroke="currentColor"
                    strokeWidth={1.2}
                    opacity={inView ? 1 : 0}
                    style={{ transform: `translate(${px(w)}px, ${py(L(w))}px)` }}
                  />
                </svg>
              );
            })}
          </div>
        );
      }}
    </AnimatedDiagram>
  );
}
