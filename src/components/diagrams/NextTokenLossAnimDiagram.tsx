"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The sentence and the made-up probabilities of the true next token from next_token_loss.py.
const TOKENS = ["the", "cat", "sat", "on", "the", "mat", "."];
const P_TRUE = [0.4, 0.6, 0.8, 0.9, 0.6, 0.65];
const LOSS = P_TRUE.map((p) => -Math.log(p));
const running = LOSS.map((_, i) => LOSS.slice(0, i + 1).reduce((a, b) => a + b, 0) / (i + 1));
const AVG = running[running.length - 1];
const UNIFORM = Math.log(6);
const f2 = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);

const steps: AnimStep[] = [
  { label: <>One sentence of 7 tokens gives 6 training examples: each token is predicted from the tokens before it.</>, ms: 2600 },
  ...P_TRUE.map((p, i) => ({
    label: (
      <>
        Input &quot;{TOKENS.slice(0, i + 1).join(" ")}&quot;, target &quot;{TOKENS[i + 1]}&quot;. The model gave it p = {f2(p)}, so the loss is -log({f2(p)}) = <b className="text-foreground">{f3(LOSS[i])}</b>.
      </>
    ),
    ms: i === 0 ? 2800 : 2200,
  })),
  {
    label: (
      <>
        Average over the 6 positions: <b className="text-foreground">{f3(AVG)}</b>, far below {f3(UNIFORM)} for uniform guessing. Backpropagation then lowers this number.
      </>
    ),
    ms: 3400,
  },
];

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";

/** Next-token training on one sentence: the context grows one token at a time, each target gets a loss bar, and the running average is the training loss. */
export function NextTokenLossAnimDiagram() {
  const bw = 62;
  const gap = 8;
  const x0 = 12;
  const ty = 30;
  const th = 34;
  const base = 250;
  const scale = 120; // pixels per unit of loss
  const colX = (i: number) => x0 + i * (bw + gap);
  return (
    <AnimatedDiagram
      title="One sentence, six predictions, one loss"
      size="md"
      steps={steps}
      ariaLabel={`Animation: the sentence "the cat sat on the mat ." is read from left to right. At each position the tokens so far are the input and the next token is the target. The losses ${LOSS.map(f3).join(", ")} appear as bars, and their average ${f3(AVG)} is the training loss.`}
      caption="Example probabilities from the code cell above. Each bar is minus the log of the probability the model gave to the true next token."
    >
      {(s) => {
        const k = Math.min(s, P_TRUE.length); // number of predictions made so far
        const done = s > P_TRUE.length;
        const avg = k > 0 ? running[k - 1] : 0;
        return (
          <svg viewBox="0 0 512 300" className="mx-auto h-auto w-full max-w-2xl">
            {TOKENS.map((t, i) => {
              const isTarget = !done && k > 0 && i === k;
              const inContext = !done && k > 0 && i < k;
              const fill = isTarget ? CYAN : inContext ? VIOLET : "currentColor";
              return (
                <g key={i}>
                  <rect x={colX(i)} y={ty} width={bw} height={th} rx={7} fill={fill} fillOpacity={isTarget || inContext ? 0.25 : 0.06} stroke={isTarget ? CYAN : inContext ? VIOLET : "currentColor"} strokeOpacity={isTarget || inContext ? 1 : 0.3} strokeWidth={isTarget ? 2.5 : 1.5} />
                  <text x={colX(i) + bw / 2} y={ty + 23} textAnchor="middle" fontSize={17} fontWeight={600} fill="currentColor">
                    {t}
                  </text>
                </g>
              );
            })}
            <g fontSize={13} fill="currentColor" opacity={!done && k > 0 ? 0.85 : 0}>
              <text x={x0} y={ty - 10} fill={VIOLET}>
                input
              </text>
              <text x={colX(Math.max(k, 1)) + bw / 2} y={ty - 10} textAnchor="middle" fill={CYAN}>
                target
              </text>
            </g>

            <line x1={x0} x2={colX(6) + bw} y1={base} y2={base} stroke="currentColor" strokeOpacity={0.4} />
            {LOSS.map((l, i) => {
              const shown = i < k;
              const h = l * scale;
              return (
                <g key={i} opacity={shown ? 1 : 0}>
                  <rect x={colX(i + 1) + 10} y={base - h} width={bw - 20} height={h} rx={4} fill={AMBER} fillOpacity={i === k - 1 && !done ? 0.55 : 0.3} stroke={AMBER} strokeWidth={1.5} />
                  <text x={colX(i + 1) + bw / 2} y={base - h - 6} textAnchor="middle" fontSize={14} fill="currentColor">
                    {f2(l)}
                  </text>
                  <text x={colX(i + 1) + bw / 2} y={base + 18} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.7}>
                    {`p ${f2(P_TRUE[i])}`}
                  </text>
                </g>
              );
            })}
            <g opacity={k > 0 ? 1 : 0} style={{ transform: `translate(0px, ${-avg * scale}px)` }}>
              <line x1={x0} x2={colX(6) + bw} y1={base} y2={base} stroke={VIOLET} strokeWidth={2.5} strokeDasharray="7 5" />
            </g>
            <text x={x0} y={base - 150} fontSize={14} fill="currentColor" opacity={0.75}>
              loss per position
            </text>
            <text x={x0} y={base + 44} fontSize={15} fontWeight={600} fill="currentColor">
              {k > 0 ? `average so far: ${f3(avg)}` : "average so far: none yet"}
            </text>
            <text x={colX(6) + bw} y={base + 44} fontSize={13} textAnchor="end" fill={VIOLET}>
              dashed line = average
            </text>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
