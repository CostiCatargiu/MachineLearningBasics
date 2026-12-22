"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Lesson 7: one gradient step on the logits of the cat, dog and bird example. The gradient of
// softmax plus cross-entropy with respect to the logits is p − y; the step uses η = 1.
const classes = ["cat", "dog", "bird"];
const target = [1, 0, 0];
const ETA = 1;
const softmax = (z: number[]) => {
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const s = e.reduce((a, v) => a + v, 0);
  return e.map((v) => v / s);
};
const z0 = [2.0, 1.0, 0.1];
const p0 = softmax(z0);
const grad = p0.map((p, i) => p - target[i]);
const z1 = z0.map((z, i) => z - ETA * grad[i]);
const p1 = softmax(z1);
const loss0 = -Math.log(p0[0]);
const loss1 = -Math.log(p1[0]);

const minus = (s: string) => (s.startsWith("-") ? `−${s.slice(1)}` : s);
const n3 = (v: number) => minus(v.toFixed(3));
const s3 = (v: number) => (v > 0 ? `+${v.toFixed(3)}` : minus(v.toFixed(3)));

const steps: AnimStep[] = [
  {
    label: `Start: the logits ${z0.map((v) => v.toFixed(1)).join(", ")} give the probabilities ${p0.map(n3).join(", ")}. The photo shows a cat, so the loss is −log ${n3(p0[0])} = ${n3(loss0)}.`,
    ms: 3000,
  },
  { label: <>The target is the one-hot vector y = (1, 0, 0): all of the probability should go to cat (dashed line at 1).</>, ms: 2600 },
  {
    label: `The gradient for each logit is p − y: ${n3(p0[0])} − 1 = ${n3(grad[0])} for cat, ${n3(grad[1])} − 0 for dog and ${n3(grad[2])} − 0 for bird.`,
    ms: 3400,
  },
  {
    label: `Gradient descent with η = ${ETA} subtracts the gradient: cat rises by ${grad[0] < 0 ? (-grad[0]).toFixed(3) : ""} to ${z1[0].toFixed(3)}, dog falls to ${z1[1].toFixed(3)}, bird falls to ${z1[2].toFixed(3)}.`,
    ms: 3400,
  },
  {
    label: `Softmax of the new logits: ${p1.map(n3).join(", ")}. Cat went from ${n3(p0[0])} to ${n3(p1[0])}.`,
    ms: 3000,
  },
  {
    label: `The loss fell from ${n3(loss0)} to ${n3(loss1)}. The true class was pulled up, and each wrong class was pushed down by its own probability.`,
    ms: 3400,
  },
];

const COLORS = ["#7c5cff", "#22d3ee", "#fbbf24"];
const PINK = "#f472b6";
const GREEN = "#34d399";

const BASE = 244;
const LOGIT_UNIT = 62;
const ONE = 170;
const BW = 46;
const ZX = [80, 160, 240];
const PX = [400, 480, 560];

const bar = (x: number, h: number) => ({ transformOrigin: "0 0", transform: `translate(${x - BW / 2}px, ${Math.round((BASE - h) * 100) / 100}px) scale(${BW}, ${Math.max(Math.round(h * 100) / 100, 0.5)})` });
const move = (x: number, y: number) => ({ transform: `translate(${Math.round(x * 100) / 100}px, ${Math.round(y * 100) / 100}px)` });

/** One gradient step on three logits: the gradient p − y pulls the true class up and pushes the others down, and the loss falls. */
export function LogitStepAnimDiagram() {
  return (
    <AnimatedDiagram
      title="One gradient step on the logits"
      size="md"
      steps={steps}
      ariaLabel={`Animation of one training step on the logits 2.0, 1.0 and 0.1 for cat, dog and bird, with cat as the true class. The probabilities are ${p0.map(n3).join(", ")} and the loss is ${n3(loss0)}. The gradient p minus y is ${grad.map(n3).join(", ")}. Subtracting it gives the logits ${z1.map(n3).join(", ")}, the probabilities ${p1.map(n3).join(", ")} and the loss ${n3(loss1)}.`}
      caption="For softmax with cross-entropy, the gradient of each logit is its probability minus its target: p − y."
    >
      {(s) => {
        const z = s >= 3 ? z1 : z0;
        const p = s >= 4 ? p1 : p0;
        const loss = s >= 4 ? loss1 : loss0;
        return (
          <svg viewBox="0 0 640 300" className="mx-auto h-auto w-full min-w-[480px] max-w-[40rem]">

            <text x={160} y={24} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor">
              logits z
            </text>
            <text x={480} y={24} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor">
              probabilities p
            </text>
            <line x1={36} x2={284} y1={BASE} y2={BASE} stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.5} />
            <line x1={356} x2={604} y1={BASE} y2={BASE} stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.5} />
            <text x={320} y={150} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.75}>
              softmax
            </text>
            <line x1={296} x2={344} y1={160} y2={160} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} />
            <path d="M338 155 L346 160 L338 165" fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} />

            {/* the target: probability 1 for cat */}
            <g opacity={s >= 1 && s <= 2 ? 1 : 0.35}>
              <line x1={PX[0] - BW / 2 - 6} x2={PX[0] + BW / 2 + 6} y1={BASE - ONE} y2={BASE - ONE} stroke={GREEN} strokeWidth={2} strokeDasharray="5 4" />
              <text x={PX[0] + BW / 2 + 10} y={BASE - ONE + 5} textAnchor="start" fontSize={13} fill="currentColor">
                y = 1
              </text>
            </g>

            {classes.map((c, i) => {
              const zh = z[i] * LOGIT_UNIT;
              const ph = p[i] * ONE;
              const showGrad = s >= 2 && s <= 3;
              return (
                <g key={c}>
                  {/* logit bar */}
                  <rect x={0} y={0} width={1} height={1} fill={COLORS[i]} fillOpacity={0.3} stroke={COLORS[i]} strokeWidth={2} vectorEffect="non-scaling-stroke" style={bar(ZX[i], zh)} />
                  <text x={0} y={0} textAnchor="middle" fontSize={15} fontWeight={600} fill="currentColor" style={move(ZX[i], BASE - zh - 8)}>
                    {s >= 3 ? z[i].toFixed(3) : z[i].toFixed(1)}
                  </text>
                  <text x={ZX[i]} y={BASE + 20} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.8}>
                    {c}
                  </text>

                  {/* where the logit was before the step */}
                  <line
                    x1={ZX[i] - BW / 2 - 5}
                    x2={ZX[i] + BW / 2 + 5}
                    y1={Math.round((BASE - z0[i] * LOGIT_UNIT) * 100) / 100}
                    y2={Math.round((BASE - z0[i] * LOGIT_UNIT) * 100) / 100}
                    stroke={PINK}
                    strokeWidth={2}
                    strokeDasharray="4 3"
                    opacity={s >= 3 ? 0.9 : 0}
                  />

                  {/* probability bar */}
                  <rect x={0} y={0} width={1} height={1} fill={COLORS[i]} fillOpacity={0.3} stroke={i === 0 ? GREEN : COLORS[i]} strokeWidth={i === 0 ? 2.5 : 2} vectorEffect="non-scaling-stroke" style={bar(PX[i], ph)} />
                  <text x={0} y={0} textAnchor="middle" fontSize={15} fontWeight={600} fill="currentColor" style={move(PX[i], BASE - ph - 8)}>
                    {n3(p[i])}
                  </text>
                  <text x={PX[i]} y={BASE + 20} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.8} fontWeight={i === 0 ? 700 : 400}>
                    {c}
                  </text>

                  {/* the gradient p − y under each class */}
                  <g opacity={showGrad ? 1 : 0}>
                    <rect x={ZX[i] - 36} y={BASE + 28} width={72} height={24} rx={6} fill={PINK} fillOpacity={0.16} stroke={PINK} strokeWidth={1.2} />
                    <text x={ZX[i]} y={BASE + 45} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">
                      {s === 3 ? s3(-ETA * grad[i]) : n3(grad[i])}
                    </text>
                    <rect x={PX[i] - 36} y={BASE + 28} width={72} height={24} rx={6} fill={PINK} fillOpacity={0.16} stroke={PINK} strokeWidth={1.2} />
                    <text x={PX[i]} y={BASE + 45} textAnchor="middle" fontSize={13} fill="currentColor">
                      {`${n3(p0[i])} − ${target[i]}`}
                    </text>
                  </g>
                </g>
              );
            })}

            <text x={320} y={BASE + 45} textAnchor="middle" fontSize={13} fill="currentColor" opacity={s === 2 ? 0.8 : 0}>
              ∂L/∂z
            </text>
            <text x={320} y={BASE + 45} textAnchor="middle" fontSize={13} fill="currentColor" opacity={s === 3 ? 0.8 : 0}>
              −η·∂L/∂z
            </text>

            {/* the loss */}
            <g>
              <rect x={226} y={8} width={188} height={38} rx={10} fill={s === 5 ? GREEN : PINK} fillOpacity={0.14} stroke={s === 5 ? GREEN : PINK} strokeWidth={1.5} />
              <text x={320} y={33} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">
                {s === 5 ? `L: ${n3(loss0)} → ${n3(loss1)}` : `L = −log ${n3(p[0])} = ${n3(loss)}`}
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
