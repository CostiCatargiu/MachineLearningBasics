"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The data of "Your first model, in 6 lines": hours studied and exam scores.
const hours = [1, 2, 3, 4, 5, 6, 7, 8];
const score = [52, 55, 61, 64, 70, 74, 79, 83];
const N = hours.length;
const LR = 0.03;
const W0 = 0;
const B0 = 50;
const CHECKPOINTS = [0, 1, 2, 3, 10, 50, 200, 1000];

const mse = (w: number, b: number) => hours.reduce((s, x, i) => s + (score[i] - (w * x + b)) ** 2, 0) / N;

type State = { round: number; w: number; b: number; loss: number };
const states: State[] = (() => {
  const out: State[] = [];
  let w = W0;
  let b = B0;
  for (let t = 0; t <= CHECKPOINTS[CHECKPOINTS.length - 1]; t++) {
    if (CHECKPOINTS.includes(t)) out.push({ round: t, w, b, loss: mse(w, b) });
    const r = hours.map((x, i) => score[i] - (w * x + b));
    const gw = (-2 / N) * hours.reduce((s, x, i) => s + x * r[i], 0);
    const gb = (-2 / N) * r.reduce((s, v) => s + v, 0);
    w -= LR * gw;
    b -= LR * gb;
  }
  return out;
})();

const f2 = (v: number) => v.toFixed(2);
const fl = (v: number) => (v >= 10 ? v.toFixed(1) : v.toFixed(3));
const first = states[0];
const res0 = score.map((y) => y - B0);

// Frame 0: the guess, frame 1: measure it, then one frame per later checkpoint.
type Frame = { k: number; phase: 0 | 1 | 2 };
const frames: Frame[] = [{ k: 0, phase: 0 }, { k: 0, phase: 1 }, ...states.slice(1).map((_, i) => ({ k: i + 1, phase: 2 as const }))];

const steps: AnimStep[] = frames.map(({ k, phase }) => {
  const st = states[k];
  const prev = states[k - 1];
  let label: string;
  if (phase === 0) label = `Predict: start with a guess, w = ${W0} and b = ${B0}, so the model predicts a score of ${B0} for every student.`;
  else if (phase === 1)
    label = `Measure: the students score ${Math.min(...res0)} to ${Math.max(...res0)} points above the line, and the mean squared error is ${fl(first.loss)}.`;
  else if (k === 1) label = `Adjust: nudge w and b against the gradient with a learning rate of ${LR}, to w = ${f2(st.w)} and b = ${f2(st.b)}: the loss falls to ${fl(st.loss)}.`;
  else if (k === 2) label = `The line overshot and is too steep, so the next round lowers w to ${f2(st.w)}: the loss falls to ${fl(st.loss)}.`;
  else if (k === states.length - 1)
    label = `After ${st.round} rounds the line settles at score = ${f2(st.w)} × hours + ${f2(st.b)}, the same line np.polyfit finds in the code below.`;
  else label = `The loop repeats. After round ${st.round}, w = ${f2(st.w)} and b = ${f2(st.b)}, and the loss is down from ${fl(prev.loss)} to ${fl(st.loss)}.`;
  return { label, ms: phase < 2 || k === 1 || k === states.length - 1 ? 3000 : 2300 };
});

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

const px = (h: number) => 58 + h * 32;
const py = (s: number) => 262 - (s - 40) * 4;
const PHASES = [
  { text: "predict", color: VIOLET },
  { text: "measure", color: PINK },
  { text: "adjust", color: AMBER },
];
const TABLE = { x: 384, y: 118, row: 21, barX: 476, barW: 104 };

/** The learning loop fitting a straight line: predict, measure the error, adjust w and b, with the loss falling round by round. */
export function FitLoopAnimDiagram() {
  return (
    <AnimatedDiagram
      title="The learning loop fits a line"
      size="md"
      steps={steps}
      ariaLabel={`Animation of the learning loop on 8 students, hours studied against exam score. The model starts as the flat line score = 50, with a mean squared error of ${fl(first.loss)}. Each round predicts, measures the error and adjusts w and b by gradient descent. The loss falls to ${states
        .slice(1)
        .map((s) => fl(s.loss))
        .join(", ")} and the line ends at score = ${f2(states[states.length - 1].w)} times hours plus ${f2(states[states.length - 1].b)}.`}
      caption="The pink bars are the errors. Each round makes them smaller, so the loss on the right shrinks."
    >
      {(s) => {
        const { k, phase } = frames[s];
        const st = states[k];
        const showRes = phase >= 1;
        const x0 = px(0);
        const y0 = py(st.b);
        const dx = px(9) - px(0);
        const dy = py(st.w * 9 + st.b) - y0;
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        const len = Math.hypot(dx, dy);
        return (
          <svg viewBox="0 0 640 290" className="mx-auto h-auto w-full max-w-[38rem]">
            <defs>
              <clipPath id="fl-clip">
                <rect x={px(0)} y={py(95)} width={px(9) - px(0)} height={py(40) - py(95)} />
              </clipPath>
            </defs>

            {/* axes */}
            <g stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.5}>
              <line x1={px(0)} x2={px(9)} y1={py(40)} y2={py(40)} />
              <line x1={px(0)} x2={px(0)} y1={py(40)} y2={py(95)} />
            </g>
            <g fill="currentColor" fontSize={15} opacity={0.7} textAnchor="middle">
              {[0, 2, 4, 6, 8].map((h) => (
                <text key={h} x={px(h)} y={py(40) + 20}>
                  {h}
                </text>
              ))}
              {[40, 60, 80].map((v) => (
                <text key={v} x={px(0) - 8} y={py(v) + 5} textAnchor="end">
                  {v}
                </text>
              ))}
              <text x={px(9)} y={py(40) - 8} textAnchor="end">
                hours studied
              </text>
              <text x={px(0) + 6} y={py(95) + 14} textAnchor="start">
                score
              </text>
            </g>

            {/* residuals, then the line, then the points */}
            <g clipPath="url(#fl-clip)">
              {hours.map((h, i) => {
                const pred = st.w * h + st.b;
                const top = py(Math.max(pred, score[i]));
                const height = py(Math.min(pred, score[i])) - top;
                return (
                  <line
                    key={h}
                    x1={0}
                    y1={0}
                    x2={0}
                    y2={1}
                    stroke={PINK}
                    strokeWidth={3}
                    vectorEffect="non-scaling-stroke"
                    opacity={showRes ? 0.85 : 0}
                    style={{ transformOrigin: "0 0", transform: `translate(${px(h)}px, ${top}px) scale(1, ${Math.max(height, 0.01)})` }}
                  />
                );
              })}
              <line
                x1={0}
                y1={0}
                x2={1}
                y2={0}
                stroke={VIOLET}
                strokeWidth={3}
                vectorEffect="non-scaling-stroke"
                style={{ transformOrigin: "0 0", transform: `translate(${x0}px, ${y0}px) rotate(${angle}deg) scale(${len}, 1)` }}
              />
            </g>
            {hours.map((h, i) => (
              <circle key={h} cx={px(h)} cy={py(score[i])} r={5.5} fill={CYAN} fillOpacity={0.35} stroke={CYAN} strokeWidth={2} />
            ))}

            {/* the loop */}
            {PHASES.map((p, i) => {
              const on = phase === i || phase === 2;
              const x = 384 + i * 86;
              return (
                <g key={p.text}>
                  <rect x={x} y={10} width={78} height={30} rx={15} fill={p.color} fillOpacity={on ? 0.3 : 0.06} stroke={p.color} strokeOpacity={on ? 1 : 0.4} strokeWidth={2} />
                  <text x={x + 39} y={30} textAnchor="middle" fill="currentColor" fontSize={15} fontWeight={on ? 700 : 400} opacity={on ? 1 : 0.6}>
                    {p.text}
                  </text>
                </g>
              );
            })}
            <text x={384} y={68} fill="currentColor" fontSize={15} opacity={0.75}>
              {`round ${st.round}`}
            </text>
            <text x={384} y={92} fill="currentColor" fontSize={16} fontWeight={600}>
              {`score = ${f2(st.w)} × hours + ${f2(st.b)}`}
            </text>

            {/* the loss, round by round */}
            <text x={TABLE.x} y={TABLE.y - 4} fill="currentColor" fontSize={15} opacity={0.75}>
              loss (MSE) after each round
            </text>
            {states.map((r, i) => {
              const y = TABLE.y + 8 + i * TABLE.row;
              const shown = i < k || (i === k && phase >= 1);
              const now = i === k && phase >= 1;
              const w = Math.max((r.loss / first.loss) * TABLE.barW, 1.5);
              return (
                <g key={r.round} opacity={shown ? 1 : 0}>
                  <text x={TABLE.x} y={y + 13} fill="currentColor" fontSize={15} opacity={now ? 1 : 0.7} fontWeight={now ? 700 : 400}>
                    {r.round}
                  </text>
                  <rect x={TABLE.barX - 52} y={y + 2} width={w} height={14} rx={3} fill={now ? PINK : GREEN} fillOpacity={0.35} stroke={now ? PINK : GREEN} strokeWidth={1.5} />
                  <text x={632} y={y + 13} textAnchor="end" fill="currentColor" fontSize={15} fontWeight={now ? 700 : 400}>
                    {fl(r.loss)}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
