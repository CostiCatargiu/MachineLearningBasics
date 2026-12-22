"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The lesson's example: logits for (cat, dog, bird), the photo shows a cat.
const classes = ["cat", "dog", "bird"];
const logits = [2.0, 1.0, 0.1];
const exps = logits.map((z) => Math.exp(z));
const total = exps.reduce((a, v) => a + v, 0);
const probs = exps.map((e) => e / total);
const loss = probs.map((p) => -Math.log(p));
const TRUE = 0;
const OTHER = 2;

const z1 = (v: number) => v.toFixed(1);
const e3 = (v: number) => v.toFixed(3);
const p3 = (v: number) => v.toFixed(3);

const steps: AnimStep[] = [
  { label: `The network outputs the logits ${logits.map(z1).join(", ")} for cat, dog and bird: raw scores, not yet probabilities.`, ms: 2600 },
  {
    label: `Exponentiate: e^${z1(logits[0])} = ${e3(exps[0])}, e^${z1(logits[1])} = ${e3(exps[1])} and e^${z1(logits[2])} = ${e3(exps[2])}, so cat is now ${(exps[0] / exps[2]).toFixed(1)} times bird.`,
    ms: 3000,
  },
  { label: `Stack them: the sum is ${exps.map(e3).join(" + ")} = ${total.toFixed(2)}.`, ms: 2600 },
  { label: `Divide every piece by ${total.toFixed(2)}: the stack now has height 1, and each piece is its share of the total.`, ms: 2600 },
  { label: `The shares are the probabilities ${probs.map(p3).join(", ")}: all positive, and they add up to 1.`, ms: 2800 },
  { label: `The photo shows a cat, so the loss is −log ${p3(probs[TRUE])} = ${loss[TRUE].toFixed(3)}.`, ms: 2600 },
  {
    label: `If the photo showed a bird, the loss would be −log ${p3(probs[OTHER])} = ${loss[OTHER].toFixed(2)}, about ${(loss[OTHER] / loss[TRUE]).toFixed(1)} times higher.`,
    ms: 3000,
  },
];

const COLORS = ["#7c5cff", "#22d3ee", "#fbbf24"];
const PINK = "#f472b6";

const BASE = 268; // y of the baseline
const UNIT = 19; // pixels per unit for logits and exponentials
const ONE = 190; // pixels for a probability of 1
const BAR_W = 58;
const SLOT = [92, 190, 288]; // bar centres
const STACK = { x: 420, w: 70 };

type Bar = { x: number; top: number; w: number; h: number };
const slotBar = (i: number, h: number): Bar => ({ x: SLOT[i] - BAR_W / 2, top: BASE - h, w: BAR_W, h });
const stackBar = (i: number, unit: number): Bar => {
  const below = exps.slice(0, i).reduce((a, v) => a + v, 0);
  const h = exps[i] * unit;
  return { x: STACK.x, top: BASE - below * unit - h, w: STACK.w, h };
};
const move = (x: number, y: number) => ({ transform: `translate(${x}px, ${y}px)` });

/** Logits become exponentials, stack into the sum, are divided by it and become probabilities, then the loss. */
export function SoftmaxAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Softmax and cross-entropy, as bars"
      size="md"
      steps={steps}
      ariaLabel={`Animation: three bars for the logits 2.0, 1.0 and 0.1 of cat, dog and bird grow into their exponentials ${exps.map(e3).join(", ")}, stack into one column of height ${total.toFixed(2)}, are scaled so the column has height 1, and come back as the probabilities ${probs.map(p3).join(", ")}. The loss for the true class cat is ${loss[TRUE].toFixed(3)}; for bird it would be ${loss[OTHER].toFixed(2)}.`}
      caption="Softmax keeps the order of the logits, makes every value positive and makes them add up to 1."
    >
      {(s) => {
        const stacked = s === 2 || s === 3;
        const unit = s === 3 ? ONE / total : UNIT;
        const bars: Bar[] = classes.map((_, i) => {
          if (s === 0) return slotBar(i, logits[i] * UNIT);
          if (s === 1) return slotBar(i, exps[i] * UNIT);
          if (stacked) return stackBar(i, unit);
          return slotBar(i, probs[i] * ONE);
        });
        const value = (i: number) => (s === 0 ? z1(logits[i]) : s <= 2 ? e3(exps[i]) : p3(probs[i]));
        const lossFor = s === 6 ? OTHER : TRUE;
        const showLoss = s >= 5;
        const header = ["logits z", "exponentials e^z", "add them up", "divide by the sum", "probabilities p", "cross-entropy L = −log p(true class)", "cross-entropy L = −log p(true class)"][s];
        const stackTop = BASE - total * unit;
        return (
          <svg viewBox="0 0 600 300" className="mx-auto h-auto w-full max-w-[36rem]">
            <text x={190} y={24} textAnchor="middle" fill="currentColor" fontSize={17} fontWeight={700}>
              {header}
            </text>

            <line x1={30} x2={350} y1={BASE} y2={BASE} stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.5} />
            <line x1={STACK.x - 20} x2={STACK.x + STACK.w + 20} y1={BASE} y2={BASE} stroke="currentColor" strokeOpacity={stacked ? 0.45 : 0} strokeWidth={1.5} />

            {/* the height of 1, for probabilities */}
            <g opacity={s >= 3 && s <= 4 ? 0.6 : 0}>
              <line x1={s === 3 ? STACK.x - 20 : 30} x2={s === 3 ? STACK.x + STACK.w + 20 : 350} y1={BASE - ONE} y2={BASE - ONE} stroke="currentColor" strokeDasharray="5 5" />
              <text x={s === 3 ? STACK.x - 26 : 356} y={BASE - ONE + 5} textAnchor={s === 3 ? "end" : "start"} fill="currentColor" fontSize={15}>
                1
              </text>
            </g>

            {/* where the stacked pieces came from */}
            {classes.map((c, i) => {
              const g = slotBar(i, exps[i] * UNIT);
              return (
                <g key={`ghost-${c}`} opacity={stacked ? 0.55 : 0}>
                  <rect x={g.x} y={g.top} width={g.w} height={g.h} fill="none" stroke={COLORS[i]} strokeWidth={1.5} strokeDasharray="5 4" />
                  <text x={SLOT[i]} y={g.top - 9} textAnchor="middle" fill="currentColor" fontSize={15}>
                    {`e^${z1(logits[i])}`}
                  </text>
                </g>
              );
            })}

            {classes.map((c, i) => {
              const b = bars[i];
              const isTrue = showLoss && i === lossFor;
              return (
                <g key={c}>
                  <rect
                    x={0}
                    y={0}
                    width={1}
                    height={1}
                    fill={COLORS[i]}
                    fillOpacity={showLoss && !isTrue ? 0.12 : 0.3}
                    stroke={isTrue ? PINK : COLORS[i]}
                    strokeWidth={isTrue ? 3 : 2}
                    vectorEffect="non-scaling-stroke"
                    style={{ transformOrigin: "0 0", transform: `translate(${b.x}px, ${b.top}px) scale(${b.w}, ${Math.max(b.h, 0.5)})` }}
                  />
                  {/* value above the bar, or beside the stack */}
                  <text
                    x={0}
                    y={0}
                    textAnchor={stacked ? "start" : "middle"}
                    fill="currentColor"
                    fontSize={16}
                    fontWeight={600}
                    style={move(stacked ? STACK.x + STACK.w + 10 : SLOT[i], stacked ? b.top + b.h / 2 + 6 : b.top - 9)}
                  >
                    {stacked ? `${c} ${value(i)}` : value(i)}
                  </text>
                  <text x={SLOT[i]} y={BASE + 22} textAnchor="middle" fill="currentColor" fontSize={16} opacity={0.8} fontWeight={isTrue ? 700 : 400}>
                    {c}
                  </text>
                </g>
              );
            })}

            {/* the sum */}
            <text x={STACK.x + STACK.w / 2} y={stackTop - 10} textAnchor="middle" fill="currentColor" fontSize={16} fontWeight={700} opacity={stacked ? 1 : 0}>
              {s === 3 ? `÷ ${total.toFixed(2)} = 1` : `sum = ${total.toFixed(2)}`}
            </text>
            <text x={350} y={60} textAnchor="end" fill="currentColor" fontSize={15} opacity={s === 4 ? 0.8 : 0}>
              {`${probs.map(p3).join(" + ")} = 1`}
            </text>

            {/* the loss */}
            <g opacity={showLoss ? 1 : 0}>
              <rect x={392} y={112} width={190} height={92} rx={12} fill={PINK} fillOpacity={0.15} stroke={PINK} strokeWidth={2} />
              <text x={487} y={140} textAnchor="middle" fill="currentColor" fontSize={15} opacity={0.8}>
                {`true class: ${classes[lossFor]}`}
              </text>
              <text x={487} y={166} textAnchor="middle" fill="currentColor" fontSize={17}>
                {`L = −log ${p3(probs[lossFor])}`}
              </text>
              <text x={487} y={192} textAnchor="middle" fill="currentColor" fontSize={19} fontWeight={700}>
                {`= ${lossFor === TRUE ? loss[lossFor].toFixed(3) : loss[lossFor].toFixed(2)}`}
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
