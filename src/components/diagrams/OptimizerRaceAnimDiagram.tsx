"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The valley of the lesson, f(x, y) = 0.05 x² + 2 y², from (−10, 1) with η = 0.45 for all three optimizers.
type P = [number, number];
const loss = ([x, y]: P) => 0.05 * x * x + 2 * y * y;
const grad = ([x, y]: P): P => [0.1 * x, 4 * y];
const LR = 0.45;
const START: P = [-10, 1];
const N = 30;

const gdPath = (() => {
  let p = START;
  const out = [p];
  for (let i = 0; i < N; i++) {
    const g = grad(p);
    p = [p[0] - LR * g[0], p[1] - LR * g[1]];
    out.push(p);
  }
  return out;
})();
const momentumPath = (() => {
  let p = START;
  let v: P = [0, 0];
  const out = [p];
  for (let i = 0; i < N; i++) {
    const g = grad(p);
    v = [0.9 * v[0] + g[0], 0.9 * v[1] + g[1]];
    p = [p[0] - LR * v[0], p[1] - LR * v[1]];
    out.push(p);
  }
  return out;
})();
const adamPath = (() => {
  let p = START;
  let m: P = [0, 0];
  let v: P = [0, 0];
  const out = [p];
  for (let t = 1; t <= N; t++) {
    const g = grad(p);
    m = [0.9 * m[0] + 0.1 * g[0], 0.9 * m[1] + 0.1 * g[1]];
    v = [0.999 * v[0] + 0.001 * g[0] ** 2, 0.999 * v[1] + 0.001 * g[1] ** 2];
    const step = (i: 0 | 1) => (LR * (m[i] / (1 - 0.9 ** t))) / (Math.sqrt(v[i] / (1 - 0.999 ** t)) + 1e-8);
    p = [p[0] - step(0), p[1] - step(1)];
    out.push(p);
  }
  return out;
})();

const runs = [
  { name: "Gradient descent", color: "#fbbf24", pts: gdPath, line: 0.95 },
  { name: "Momentum, β = 0.9", color: "#22d3ee", pts: momentumPath, line: 0.6 },
  { name: "Adam", color: "#f472b6", pts: adamPath, line: 0.95 },
];

const num = (v: number) => {
  const s = v.toFixed(2);
  return s.startsWith("-") ? `−${s.slice(1)}` : s;
};
const pt = (p: P) => `(${num(p[0])}, ${num(p[1])})`;
const Lof = (path: P[], t: number) => num(loss(path[t]));
const farthest = momentumPath.reduce((b, p, i) => (p[0] > momentumPath[b][0] ? i : b), 0);

const frames = [0, 1, 2, 4, 6, 8, 10, farthest, 16, 20, 25, 30];
const remark: Record<number, string> = {
  0: `All three start at (−10, 1), where the loss is ${num(loss(START))}.`,
  1: `Gradient descent and momentum both jump across the valley to ${pt(gdPath[1])}. Adam moves 0.45 along each axis, to ${pt(adamPath[1])}, because it divides each gradient by its own size.`,
  2: `Gradient descent flips back to y = ${num(gdPath[2][1])}: it bounces from wall to wall.`,
  4: `Momentum gathers speed along the valley: x = ${num(momentumPath[4][0])}, against ${num(gdPath[4][0])} for gradient descent.`,
  6: `The zig-zag of gradient descent shrinks, but it has only reached x = ${num(gdPath[6][0])}.`,
  8: `Momentum is already at x = ${num(momentumPath[8][0])}, next to the minimum, and still moving fast.`,
  10: `Momentum overshoots the minimum and runs on to ${pt(momentumPath[10])}.`,
  [farthest]: `Momentum turns back at x = ${num(momentumPath[farthest][0])}, after ${farthest} steps.`,
  16: `Adam's loss is down to ${Lof(adamPath, 16)}; gradient descent is at ${Lof(gdPath, 16)}.`,
  20: `Gradient descent now crawls straight along the floor of the valley, at x = ${num(gdPath[20][0])}.`,
  25: `Adam is close to the minimum, at ${pt(adamPath[25])} with loss ${Lof(adamPath, 25)}.`,
  30: `After 30 steps the losses are ${Lof(gdPath, 30)} for gradient descent, ${Lof(momentumPath, 30)} for momentum, still swinging, and ${Lof(adamPath, 30)} for Adam.`,
};

const steps: AnimStep[] = frames.map((t) => ({
  label: (
    <>
      {t > 0 && <b className="text-foreground">Step {t}. </b>}
      {remark[t]}
    </>
  ),
  ms: t === 0 ? 2200 : t === 30 ? 4000 : t === 1 ? 3200 : 2200,
}));

const view = { x0: -11, x1: 5, y0: -1.25, y1: 1.25 };
const box = { left: 18, top: 14, width: 610, height: 272 };
const sx = (x: number) => box.left + ((x - view.x0) / (view.x1 - view.x0)) * box.width;
const sy = (y: number) => box.top + ((view.y1 - y) / (view.y1 - view.y0)) * box.height;
const levels = [0.05, 0.25, 0.7, 1.5, 2.8, 4.5, 7];

/** Gradient descent, momentum and Adam taking the same 30 steps on the lesson's long valley, with their losses. */
export function OptimizerRaceAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Three optimizers, 30 steps on the same valley"
      steps={steps}
      ariaLabel={`Animation of three optimizers on the valley f(x, y) = 0.05 x² + 2 y², all starting at (−10, 1) with learning rate 0.45. Gradient descent zig-zags across the valley, then crawls along it and ends at loss ${Lof(gdPath, 30)} after 30 steps. Momentum gathers speed, overshoots the minimum to x = ${num(momentumPath[farthest][0])} and swings back, ending at loss ${Lof(momentumPath, 30)}. Adam takes steps of similar size along both axes and ends at loss ${Lof(adamPath, 30)}.`}
      caption="Computed paths: the same start (−10, 1), the same learning rate η = 0.45, and the update rules of this lesson. Contour lines join points of equal loss."
    >
      {(s) => {
        const t = frames[s];
        return (
          <svg viewBox="0 0 900 300" className="mx-auto h-auto w-full min-w-[620px]">
            <defs>
              <clipPath id="ora-clip">
                <rect x={box.left} y={box.top} width={box.width} height={box.height} rx={10} />
              </clipPath>
            </defs>
            <rect x={box.left} y={box.top} width={box.width} height={box.height} rx={10} fill="currentColor" fillOpacity={0.03} stroke="currentColor" strokeOpacity={0.2} />
            <g clipPath="url(#ora-clip)">
              {levels.map((c) => (
                <ellipse
                  key={c}
                  cx={sx(0)}
                  cy={sy(0)}
                  rx={(Math.sqrt(c / 0.05) * box.width) / (view.x1 - view.x0)}
                  ry={(Math.sqrt(c / 2) * box.height) / (view.y1 - view.y0)}
                  fill="#7c5cff"
                  fillOpacity={0.05}
                  stroke="#7c5cff"
                  strokeOpacity={0.45}
                />
              ))}
              {runs.map((r) =>
                r.pts.slice(1).map((p, i) => (
                  <line key={`${r.name}${i}`} x1={sx(r.pts[i][0])} y1={sy(r.pts[i][1])} x2={sx(p[0])} y2={sy(p[1])} stroke={r.color} strokeWidth={2.2} opacity={i < t ? r.line : 0} />
                )),
              )}
              {runs.map((r) =>
                r.pts.slice(1).map((p, i) => <circle key={`${r.name}d${i}`} cx={sx(p[0])} cy={sy(p[1])} r={2.5} fill={r.color} opacity={i < t ? 1 : 0} />),
              )}
            </g>
            <text x={sx(0)} y={sy(0) + 7} textAnchor="middle" fontSize={20} fill="currentColor">
              ★
            </text>
            <text x={sx(0) + 14} y={sy(-1.1)} fontSize={13} fill="currentColor" opacity={0.75}>
              minimum (0, 0)
            </text>
            <text x={sx(START[0]) + 12} y={sy(START[1]) + 4} fontSize={13} fill="currentColor" opacity={0.75}>
              start
            </text>
            {runs.map((r) => (
              <circle
                key={`${r.name}now`}
                cx={sx(START[0])}
                cy={sy(START[1])}
                r={7}
                fill={r.color}
                fillOpacity={0.35}
                stroke={r.color}
                strokeWidth={2.5}
                style={{ transform: `translate(${sx(r.pts[t][0]) - sx(START[0])}px, ${sy(r.pts[t][1]) - sy(START[1])}px)` }}
              />
            ))}

            <g fill="currentColor">
              <text x={648} y={40} fontSize={14} opacity={0.7}>
                step
              </text>
              <text x={890} y={40} fontSize={20} fontWeight={700} textAnchor="end">
                {`${t} of ${N}`}
              </text>
              <text x={648} y={74} fontSize={13} opacity={0.7}>
                loss f(x, y)
              </text>
            </g>
            {runs.map((r, i) => {
              const L = loss(r.pts[t]);
              const y0 = 92 + i * 66;
              return (
                <g key={`${r.name}row`}>
                  <line x1={648} y1={y0 + 8} x2={670} y2={y0 + 8} stroke={r.color} strokeWidth={3} />
                  <text x={678} y={y0 + 13} fontSize={14} fill="currentColor">
                    {r.name}
                  </text>
                  <text x={890} y={y0 + 13} fontSize={15} fontWeight={700} textAnchor="end" fill="currentColor">
                    {num(L)}
                  </text>
                  <rect x={648} y={y0 + 24} width={242} height={10} rx={5} fill="currentColor" fillOpacity={0.08} />
                  <rect
                    x={648}
                    y={y0 + 24}
                    width={242}
                    height={10}
                    rx={5}
                    fill={r.color}
                    fillOpacity={0.6}
                    style={{ transform: `scaleX(${Math.max(0.01, L / loss(START))})`, transformOrigin: "648px 0px", transformBox: "view-box" }}
                  />
                </g>
              );
            })}
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
