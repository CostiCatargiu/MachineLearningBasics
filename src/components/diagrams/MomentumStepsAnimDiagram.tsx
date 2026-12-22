"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Lesson 11: momentum (β = 0.9) against plain gradient descent on L(w) = (w − 3)², from w = 0 with η = 0.1,
// the bowl of lesson 4. Every number in the captions is computed here.
const LR = 0.1;
const BETA = 0.9;
const N = 20;
const L = (w: number) => (w - 3) ** 2;
const dL = (w: number) => 2 * (w - 3);

type Row = { g: number; v: number; w: number };
const mom: Row[] = [{ g: 0, v: 0, w: 0 }];
const gd: number[] = [0];
for (let t = 1; t <= N; t++) {
  const prev = mom[t - 1];
  const g = dL(prev.w);
  const v = BETA * prev.v + g;
  mom.push({ g, v, w: prev.w - LR * v });
  gd.push(gd[t - 1] - LR * dL(gd[t - 1]));
}

const f = (x: number, d = 2) => {
  const s = Math.abs(x) < 0.5 * 10 ** -d ? (0).toFixed(d) : x.toFixed(d);
  return s.startsWith("-") ? `−${s.slice(1)}` : s;
};
const paren = (x: number, d = 2) => (x < 0 ? `(${f(x, d)})` : f(x, d));
const farthest = mom.reduce((b, r, i) => (r.w > mom[b].w ? i : b), 0);

const frames = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 20];
const text: Record<number, string> = {
  0: "Both balls start at w = 0, where the loss is 9. The velocity v starts at 0.",
  1: `Gradient −6, so v = 0.9 · 0 + (−6) = −6 and w = 0 − 0.1 · (−6) = 0.6. The first step is the same as gradient descent.`,
  2: `v = 0.9 · (−6) + ${paren(mom[2].g)} = ${f(mom[2].v)}, so w = ${f(mom[2].w)}. Gradient descent only reaches ${f(gd[2])}.`,
  3: `v = 0.9 · ${paren(mom[2].v)} + ${paren(mom[3].g)} = ${f(mom[3].v)}: w = ${f(mom[3].w)}, almost at the minimum 3.`,
  4: `The gradient is only ${f(mom[4].g)} now, but v = ${f(mom[4].v)} still carries the ball past 3, to w = ${f(mom[4].w)}.`,
  5: `Past the minimum the gradient is +${f(mom[5].g)} and brakes: v = ${f(mom[5].v)}, w = ${f(mom[5].w)}.`,
  6: `v = ${f(mom[6].v)}: the ball slows down at w = ${f(mom[6].w)}, its farthest point.`,
  7: `v turns positive, ${f(mom[7].v)}: the ball rolls back, to w = ${f(mom[7].w)}.`,
  8: `Rolling back fast: v = ${f(mom[8].v)}, w = ${f(mom[8].w)}. Gradient descent is at ${f(gd[8])}.`,
  10: `After 10 steps momentum passes 3 again (w = ${f(mom[10].w)}) at speed v = ${f(mom[10].v)}, so it keeps swinging.`,
  20: `After 20 steps momentum is at w = ${f(mom[20].w)}, still swinging; gradient descent has crept to ${f(gd[20])}. On this easy bowl β = 0.9 keeps too much speed.`,
};

const steps: AnimStep[] = frames.map((t) => ({
  label: (
    <>
      {t > 0 && <b className="text-foreground">Step {t}. </b>}
      {text[t]}
    </>
  ),
  ms: t === 0 ? 2200 : t === 20 ? 4200 : 3000,
}));

const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const VIOLET = "#7c5cff";

const box = { left: 46, top: 18, width: 420, height: 222 };
const W0 = -0.4;
const W1 = 5.6;
const LMAX = 9.6;
const sx = (w: number) => Math.round((box.left + ((w - W0) / (W1 - W0)) * box.width) * 100) / 100;
const sy = (l: number) => Math.round((box.top + box.height - (l / LMAX) * box.height) * 100) / 100;
const curve = Array.from({ length: 61 }, (_, i) => {
  const w = W0 + ((W1 - W0) * i) / 60;
  return `${i === 0 ? "M" : "L"}${sx(w)},${sy(L(w))}`;
}).join(" ");
const axisY = box.top + box.height;

/** Momentum against plain gradient descent on the bowl of lesson 4, with the velocity and weight of every step. */
export function MomentumStepsAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Momentum, step by step, on the bowl (w − 3)²"
      steps={steps}
      ariaLabel={`Animation: two balls roll on the loss curve L(w) = (w − 3)², starting at w = 0 with learning rate 0.1. Plain gradient descent creeps towards 3 and reaches ${f(gd[20])} after 20 steps. Momentum with β = 0.9 builds up velocity, reaches 2.81 after 3 steps, overshoots to ${f(mom[farthest].w)} at step ${farthest}, rolls back and is still swinging after 20 steps.`}
      caption="Computed with v ← 0.9 v + L′(w) and w ← w − 0.1 v. The arrow under the curve is the step momentum just took, −0.1 · v."
    >
      {(s) => {
        const t = frames[s];
        const cur = mom[t];
        const prevW = t > 0 ? mom[t - 1].w : 0;
        return (
          <svg viewBox="0 0 760 286" className="mx-auto h-auto w-full min-w-[560px] max-w-4xl">
            <defs>
              <clipPath id="msa-clip">
                <rect x={box.left} y={box.top} width={box.width} height={box.height} rx={8} />
              </clipPath>
            </defs>
            <rect x={box.left} y={box.top} width={box.width} height={box.height} rx={8} fill="currentColor" fillOpacity={0.03} stroke="currentColor" strokeOpacity={0.2} />
            <path d={curve} fill="none" stroke={VIOLET} strokeWidth={2.5} clipPath="url(#msa-clip)" />
            <line x1={sx(3)} x2={sx(3)} y1={box.top + 6} y2={axisY} stroke="currentColor" strokeOpacity={0.3} strokeDasharray="4 4" />
            {[0, 1, 2, 3, 4, 5].map((w) => (
              <text key={w} x={sx(w)} y={axisY + 18} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.7}>
                {w}
              </text>
            ))}
            <text x={box.left + box.width} y={axisY + 36} textAnchor="end" fontSize={13} fill="currentColor" opacity={0.8}>
              weight w
            </text>
            <text x={box.left - 8} y={sy(9)} textAnchor="end" dominantBaseline="central" fontSize={13} fill="currentColor" opacity={0.7}>
              9
            </text>
            <text x={box.left - 8} y={sy(0)} textAnchor="end" dominantBaseline="central" fontSize={13} fill="currentColor" opacity={0.7}>
              0
            </text>
            <text x={sx(3) + 8} y={box.top + 18} fontSize={13} fill="currentColor" opacity={0.8}>
              loss L(w)
            </text>

            {mom.slice(1, N + 1).map((r, i) => (
              <circle key={`trail${i}`} cx={sx(r.w)} cy={sy(L(r.w))} r={3} fill={CYAN} opacity={i + 1 < t ? 0.45 : 0} />
            ))}

            <line
              x1={sx(prevW)}
              x2={sx(cur.w)}
              y1={axisY - 12}
              y2={axisY - 12}
              stroke={CYAN}
              strokeWidth={3}
              opacity={t > 0 ? 1 : 0}
              markerEnd={t > 0 ? "url(#msa-arrow)" : undefined}
            />
            <defs>
              <marker id="msa-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill={CYAN} />
              </marker>
            </defs>

            <circle
              cx={sx(0)}
              cy={sy(L(0))}
              r={8}
              fill={AMBER}
              fillOpacity={0.35}
              stroke={AMBER}
              strokeWidth={2.5}
              style={{ transform: `translate(${Math.round((sx(gd[t]) - sx(0)) * 100) / 100}px, ${Math.round((sy(L(gd[t])) - sy(L(0))) * 100) / 100}px)` }}
            />
            <circle
              cx={sx(0)}
              cy={sy(L(0))}
              r={8}
              fill={CYAN}
              fillOpacity={0.4}
              stroke={CYAN}
              strokeWidth={2.5}
              style={{ transform: `translate(${Math.round((sx(cur.w) - sx(0)) * 100) / 100}px, ${Math.round((sy(L(cur.w)) - sy(L(0))) * 100) / 100}px)` }}
            />

            <g fill="currentColor">
              <text x={496} y={36} fontSize={14} opacity={0.7}>
                step
              </text>
              <text x={748} y={36} fontSize={20} fontWeight={700} textAnchor="end">{`${t} of ${N}`}</text>

              <line x1={496} x2={518} y1={68} y2={68} stroke={CYAN} strokeWidth={3} />
              <text x={526} y={73} fontSize={14} fontWeight={600}>
                Momentum, β = 0.9
              </text>
              <text x={510} y={100} fontSize={14} opacity={0.75}>
                gradient g
              </text>
              <text x={748} y={100} fontSize={15} textAnchor="end">
                {t > 0 ? f(cur.g) : "–"}
              </text>
              <text x={510} y={124} fontSize={14} opacity={0.75}>
                velocity v
              </text>
              <text x={748} y={124} fontSize={15} fontWeight={700} textAnchor="end">
                {f(cur.v)}
              </text>
              <text x={510} y={148} fontSize={14} opacity={0.75}>
                weight w
              </text>
              <text x={748} y={148} fontSize={15} fontWeight={700} textAnchor="end">
                {f(cur.w)}
              </text>
              <text x={510} y={172} fontSize={14} opacity={0.75}>
                loss
              </text>
              <text x={748} y={172} fontSize={15} textAnchor="end">
                {f(L(cur.w))}
              </text>

              <line x1={496} x2={518} y1={210} y2={210} stroke={AMBER} strokeWidth={3} />
              <text x={526} y={215} fontSize={14} fontWeight={600}>
                Gradient descent
              </text>
              <text x={510} y={242} fontSize={14} opacity={0.75}>
                weight w
              </text>
              <text x={748} y={242} fontSize={15} fontWeight={700} textAnchor="end">
                {f(gd[t])}
              </text>
              <text x={510} y={266} fontSize={14} opacity={0.75}>
                loss
              </text>
              <text x={748} y={266} fontSize={15} textAnchor="end">
                {f(L(gd[t]))}
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
