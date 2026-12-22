"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// One preference pair and the reward model's loss -log sigma(r(A) - r(B)). Example rewards start the wrong way round.
// For the picture, the two rewards move like free parameters with gradient steps of learning rate 0.5.
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const LR = 0.5;
const N_STEPS = 5;
const HIST = (() => {
  let a = 0.5;
  let b = 2.0;
  const out: { a: number; b: number; p: number; loss: number }[] = [];
  for (let i = 0; i <= N_STEPS; i++) {
    const p = sigmoid(a - b);
    out.push({ a, b, p, loss: -Math.log(p) });
    const g = 1 - p; // slope of the loss is -(1 - p) for r(A) and +(1 - p) for r(B)
    a += LR * g;
    b -= LR * g;
  }
  return out;
})();
const LAST = HIST[HIST.length - 1];

const f2 = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);

const steps: AnimStep[] = [
  { label: "A preference pair: one prompt and two answers written by the model.", ms: 2600 },
  { label: "A person reads both and marks answer A as better. That one choice is the whole label.", ms: 2600 },
  { label: `The untrained reward model scores them the wrong way round: r(A) = ${f2(HIST[0].a)}, r(B) = ${f2(HIST[0].b)}.`, ms: 2600 },
  { label: `σ(${f2(HIST[0].a)} − ${f2(HIST[0].b)}) = σ(${f2(HIST[0].a - HIST[0].b)}) = ${f3(HIST[0].p)}: it gives A a ${Math.round(HIST[0].p * 100)} % chance of being better. Loss −log ${f3(HIST[0].p)} = ${f3(HIST[0].loss)}.`, ms: 3200 },
  ...HIST.slice(1).map((h, i) => ({
    label:
      i === 0
        ? `A gradient step raises r(A) and lowers r(B), each by ${LR} × (1 − ${f3(HIST[0].p)}) = ${f3(LR * (1 - HIST[0].p))}. Now P = ${f3(h.p)}, loss ${f3(h.loss)}.`
        : `Step ${i + 1}: r(A) = ${f2(h.a)}, r(B) = ${f2(h.b)}, P = ${f3(h.p)}, loss ${f3(h.loss)}.`,
    ms: i === 0 ? 3200 : 2000,
  })),
  {
    label: (
      <>
        After {N_STEPS} steps the reward model agrees with the person: A gets the higher reward, and the loss fell from {f3(HIST[0].loss)} to <b className="text-foreground">{f3(LAST.loss)}</b>.
      </>
    ),
    ms: 3400,
  },
];

const CYAN = "#22d3ee";
const PINK = "#f472b6";
const GREEN = "#34d399";
const VIOLET = "#7c5cff";

const ZERO_X = 334;
const UNIT = 62; // pixels per unit of reward (largest reward is about 2)

/** A preference pair, a person's choice, and the reward model learning to give the preferred answer the higher reward. */
export function RewardPairAnimDiagram() {
  return (
    <AnimatedDiagram
      title="What the reward model learns from one pair"
      size="md"
      steps={steps}
      ariaLabel={`Animation: the prompt asks what the error "list index out of range" means. Answer A explains it with an example; answer B only says to check the code. A person prefers A. The reward model starts with r(A) = ${f2(HIST[0].a)} and r(B) = ${f2(HIST[0].b)}, so the probability it gives to A being better is ${f3(HIST[0].p)} and the loss is ${f3(HIST[0].loss)}. Over ${N_STEPS} gradient steps r(A) rises to ${f2(LAST.a)}, r(B) falls to ${f2(LAST.b)}, the probability rises to ${f3(LAST.p)} and the loss falls to ${f3(LAST.loss)}.`}
      caption="Example rewards. A real reward model learns from many thousands of pairs at once, and it changes its weights, not the two numbers directly."
    >
      {(s) => {
        const h = HIST[Math.max(0, Math.min(HIST.length - 1, s - 3))];
        const showR = s >= 2;
        const showP = s >= 3;
        const chosen = s >= 1;
        return (
          <svg viewBox="0 0 480 300" className="mx-auto h-auto w-full max-w-2xl">
            <g fill="currentColor">
              <text x={8} y={20} fontSize={15} fontWeight={700}>
                Prompt: what does &quot;list index out of range&quot; mean?
              </text>
              {[
                { key: "A", color: CYAN, lines: ["Explains it: a list of 3 items has", "positions 0 to 2, so my_list[3] fails."], r: h.a },
                { key: "B", color: PINK, lines: ["Vague: \"a common error with many", "causes. Check your code carefully.\""], r: h.b },
              ].map((ans, i) => {
                const y = 34 + i * 88;
                const win = chosen && ans.key === "A";
                return (
                  <g key={ans.key}>
                    <rect x={8} y={y} width={298} height={78} rx={10} fill={ans.color} fillOpacity={win ? 0.2 : 0.08} stroke={ans.color} strokeWidth={win ? 2.5 : 1.2} />
                    <text x={20} y={y + 24} fontSize={15} fontWeight={700}>
                      Answer {ans.key}
                    </text>
                    <g opacity={win ? 1 : 0}>
                      <rect x={210} y={y + 8} width={88} height={24} rx={12} fill={GREEN} fillOpacity={0.3} stroke={GREEN} />
                      <text x={254} y={y + 25} textAnchor="middle" fontSize={13} fontWeight={700}>
                        preferred
                      </text>
                    </g>
                    {ans.lines.map((l, k) => (
                      <text key={k} x={20} y={y + 46 + k * 18} fontSize={14} opacity={0.85}>
                        {l}
                      </text>
                    ))}
                    <g opacity={showR ? 1 : 0}>
                      <text x={320} y={y + 24} fontSize={15} fontWeight={700}>
                        r({ans.key}) = {f2(ans.r)}
                      </text>
                      <line x1={ZERO_X} x2={ZERO_X} y1={y + 36} y2={y + 70} stroke="currentColor" strokeOpacity={0.4} />
                      <rect x={ZERO_X} y={y + 42} width={UNIT} height={22} rx={3} fill={ans.color} fillOpacity={0.6} style={{ transformOrigin: "left", transform: `scaleX(${f3(ans.r)})` }} />
                      <text x={ZERO_X - 6} y={y + 58} textAnchor="end" fontSize={13} opacity={0.7}>
                        0
                      </text>
                    </g>
                  </g>
                );
              })}
              <g opacity={showP ? 1 : 0}>
                <rect x={8} y={214} width={464} height={78} rx={10} fill={VIOLET} fillOpacity={0.08} stroke={VIOLET} strokeOpacity={0.6} />
                <text x={20} y={238} fontSize={15} fontWeight={700}>
                  P(A better) = σ({f2(h.a)} − {f2(h.b)}) = {f3(h.p)}
                </text>
                <text x={20} y={260} fontSize={15}>
                  loss = −log {f3(h.p)} = {f3(h.loss)}
                </text>
                <rect x={20} y={270} width={440} height={12} rx={3} fill="currentColor" fillOpacity={0.08} />
                <rect x={20} y={270} width={440} height={12} rx={3} fill={VIOLET} fillOpacity={0.7} style={{ transformOrigin: "left", transform: `scaleX(${f3(h.p)})` }} />
              </g>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
