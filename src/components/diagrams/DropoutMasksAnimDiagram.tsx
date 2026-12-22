"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Dropout with p = 0.5 on a layer of 4 values: three training steps with different masks, the average, then test time.
const H = [2, 0.5, 1, 3];
const P = 0.5;
const MASKS = [
  [1, 0, 1, 0],
  [0, 1, 1, 1],
  [1, 1, 0, 1],
];
const ALL = [1, 1, 1, 1];
const out = (m: number[], train: boolean) => H.map((h, i) => (train ? (m[i] * h) / (1 - P) : h));
const total = (v: number[]) => v.reduce((a, b) => a + b, 0);
// Average of the sum over all 16 equally likely masks.
const AVG = Array.from({ length: 16 }, (_, k) => total(out([0, 1, 2, 3].map((i) => (k >> i) & 1), true))).reduce((a, b) => a + b, 0) / 16;
const fmt = (v: number) => `${+v.toFixed(2)}`;

type Frame = { mask: number[]; train: boolean; step: string };
const FRAMES: Frame[] = [
  { mask: ALL, train: false, step: "The layer's outputs" },
  ...MASKS.map((m, i) => ({ mask: m, train: true, step: `Training step ${i + 1}` })),
  { mask: ALL, train: false, step: "On average" },
  { mask: ALL, train: false, step: "Test time: dropout off" },
];
const SUMS = MASKS.map((m) => total(out(m, true)));

const steps: AnimStep[] = [
  { label: `A hidden layer outputs h = (${H.join(", ")}). The next neuron adds them up (all its weights are 1 here): ${fmt(total(H))}.`, ms: 2600 },
  ...MASKS.map((m, i) => ({
    label: `Step ${i + 1}: a new random mask switches off ${m.filter((x) => !x).length} of 4 neurons. The kept ones are divided by 1 − p = 0.5, so doubled: the sum is ${fmt(SUMS[i])}.`,
    ms: 2600,
  })),
  { label: `Each step sees a different, thinned network. Averaged over all 16 possible masks, the sum is ${fmt(AVG)}, the same as without dropout: that is what the division by 1 − p is for.`, ms: 3400 },
  { label: `At test time dropout is off: every neuron passes its value unchanged, and the sum is ${fmt(total(H))}.`, ms: 2600 },
];

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";

/** Dropout with p = 0.5: random masks in training, the scaled outputs, and the same layer at test time. */
export function DropoutMasksAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Dropout, step by step"
      size="md"
      steps={steps}
      ariaLabel={`Animation: a layer of 4 neurons with outputs ${H.join(", ")} feeds one neuron that adds them up. In three training steps a different random half of the neurons is switched off and the kept values are doubled, giving the sums ${SUMS.join(", ")}. Averaged over all masks the sum is ${AVG}, as without dropout. At test time all neurons pass their values and the sum is ${total(H)}.`}
      caption="Dropout rate p = 0.5. Crossed-out neurons pass 0 in that step; the next step draws a new mask."
    >
      {(s) => {
        const fr = FRAMES[s];
        const vals = out(fr.mask, fr.train);
        const avg = s === 4;
        const sum = avg ? AVG : total(vals);
        return (
          <svg viewBox="0 0 560 300" className="mx-auto h-auto w-full max-w-2xl">
            <text x={20} y={28} fontSize={15} fontWeight={700} fill="currentColor">
              {fr.step}
            </text>
            <text x={540} y={28} textAnchor="end" fontSize={13} fill="currentColor" opacity={0.7}>
              {fr.train ? "mask " + fr.mask.join(" ") : avg ? "16 masks, each equally likely" : "no mask"}
            </text>
            {H.map((h, i) => {
              const y = 70 + i * 56;
              const off = fr.mask[i] === 0;
              return (
                <g key={i}>
                  <circle cx={70} cy={y} r={22} fill={off ? "currentColor" : VIOLET} fillOpacity={off ? 0.06 : 0.25} stroke={off ? "currentColor" : VIOLET} strokeOpacity={off ? 0.3 : 1} strokeWidth={2} />
                  <text x={70} y={y + 5} textAnchor="middle" fontSize={14} fill="currentColor" opacity={off ? 0.4 : 1}>
                    {h}
                  </text>
                  <g opacity={off ? 1 : 0} stroke={PINK} strokeWidth={3}>
                    <line x1={54} y1={y - 16} x2={86} y2={y + 16} />
                    <line x1={86} y1={y - 16} x2={54} y2={y + 16} />
                  </g>
                  <line x1={94} y1={y} x2={330} y2={182} stroke={off ? "currentColor" : CYAN} strokeOpacity={off ? 0.12 : 0.7} strokeWidth={off ? 1 : 2} strokeDasharray={off ? "4 4" : undefined} />
                  <rect x={160} y={y - 14} width={86} height={26} rx={6} fill="currentColor" fillOpacity={0.06} opacity={avg ? 0 : 1} />
                  <text x={203} y={y + 4} textAnchor="middle" fontSize={13} fill="currentColor" opacity={avg ? 0 : 1}>
                    {fr.train ? (off ? "0" : `${h} × 2 = ${fmt(vals[i])}`) : `${h}`}
                  </text>
                </g>
              );
            })}
            <circle cx={360} cy={182} r={30} fill={CYAN} fillOpacity={0.18} stroke={CYAN} strokeWidth={2} />
            <text x={360} y={187} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">
              Σ
            </text>
            <text x={410} y={176} fontSize={14} fill="currentColor">
              sum
            </text>
            <text x={410} y={200} fontSize={20} fontWeight={700} fill="currentColor">
              {fmt(sum)}
            </text>
            <g fontSize={12} fill="currentColor" opacity={0.75}>
              {SUMS.map((v, i) => (
                <text key={i} x={410} y={236 + i * 16} opacity={s >= i + 1 && s <= 4 ? 1 : 0}>
                  {`step ${i + 1}: ${fmt(v)}`}
                </text>
              ))}
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
