"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Lesson 8: hand-picked networks for a circle dataset. Hidden neuron j: h_j = ReLU(u_j · x − r), with u_j a unit vector
// pointing at angle 90° + j · 360° / k. Output z = 1 − 4 Σ h_j, class 1 (inside) when z > 0.
const relu = (v: number) => Math.max(0, v);
const r2 = (v: number) => Math.round(v * 100) / 100;

const DATA: [number, number, number][] = [];
for (let i = 0; i < 24; i++) {
  for (const rad of [0.35, 0.75, 1.45, 1.85]) {
    const t = (2 * Math.PI * (i + (rad > 1 ? 0.5 : 0))) / 24;
    DATA.push([rad * Math.cos(t), rad * Math.sin(t), rad < 1 ? 1 : 0]);
  }
}

const CONFIGS = [
  { k: 1, r: 0.5 },
  { k: 2, r: 0.6 },
  { k: 3, r: 0.5 },
  { k: 4, r: Math.cos(Math.PI / 4) },
  { k: 8, r: Math.cos(Math.PI / 8) },
].map(({ k, r }) => {
  const us = Array.from({ length: k }, (_, j) => {
    const a = (2 * Math.PI * j) / k + Math.PI / 2;
    return [Math.cos(a), Math.sin(a)];
  });
  const z = (x: number, y: number) => 1 - 4 * us.reduce((s, u) => s + relu(u[0] * x + u[1] * y - r), 0);
  // The class-1 region, traced by its distance from the centre in 180 directions (capped at the plot's corner).
  const outline = Array.from({ length: 180 }, (_, i) => {
    const t = (2 * Math.PI * i) / 180;
    const d = [Math.cos(t), Math.sin(t)];
    let lo = 0;
    let hi = 4;
    if (z(hi * d[0], hi * d[1]) > 0) return [hi * d[0], hi * d[1]];
    for (let it = 0; it < 40; it++) {
      const m = (lo + hi) / 2;
      if (z(m * d[0], m * d[1]) > 0) lo = m;
      else hi = m;
    }
    return [lo * d[0], lo * d[1]];
  });
  const wrong = DATA.map(([x, y, c]) => (z(x, y) > 0 ? 1 : 0) !== c);
  return { k, r, us, outline, wrong, right: wrong.filter((w) => !w).length, params: 4 * k + 1 };
});

const N = DATA.length;
const captions = [
  "1 hidden neuron draws one line, so the region is a half-plane: all the ring points in its lower part are wrong.",
  "2 hidden neurons: two parallel lines make a band. The ring points left and right of the circle are still inside it.",
  "3 hidden neurons: three lines close a triangle. Every ring point is right; 3 inner points stick out past its sides.",
  "4 hidden neurons: a square. Every training point is now on the right side.",
  "8 hidden neurons: an octagon, already close to the true circle. More neurons give more sides, so the boundary bends further.",
];
const steps: AnimStep[] = CONFIGS.map((c, i) => ({
  label: `${captions[i]} ${c.params} parameters, ${c.right} of ${N} points right.`,
  ms: 3200,
}));

const CYAN = "#22d3ee";
const VIOLET = "#7c5cff";
const PINK = "#f472b6";
const AMBER = "#fbbf24";

const RANGE = 2.3;
const S = 300;
const U = S / (2 * RANGE);
const px = (x: number) => r2(S / 2 + x * U);
const py = (y: number) => r2(S / 2 - y * U);

/** More ReLU hidden neurons give the boundary more straight sides, so it can wrap around a circle. */
export function HiddenSidesAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Each hidden neuron adds one side"
      size="md"
      steps={steps}
      ariaLabel={`Animation of a circle dataset: ${N / 2} cyan points inside a circle and ${N / 2} violet points on a ring around it. A network with 1, 2, 3, 4 and then 8 ReLU hidden neurons draws a region that is a half-plane, a band, a triangle, a square and an octagon. It gets ${CONFIGS.map((c) => c.right).join(", ")} of ${N} points right.`}
      caption="Each hidden neuron fires on the far side of its dashed line. The output says class 1 (cyan region) where the summed firing stays below 0.25. Weights are hand-picked; a trained network finds similar ones."
    >
      {(step) => {
        const c = CONFIGS[step];
        const d = `M${c.outline.map(([x, y]) => `${px(x)},${py(y)}`).join(" L")} Z`;
        return (
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 sm:flex-row sm:items-start">
            <svg viewBox={`0 0 ${S} ${S}`} className="h-auto w-full max-w-[20rem] shrink-0">
              <defs>
                <clipPath id="hs-clip">
                  <rect x={0} y={0} width={S} height={S} />
                </clipPath>
              </defs>
              <rect x={0} y={0} width={S} height={S} fill={VIOLET} fillOpacity={0.12} />
              <g clipPath="url(#hs-clip)">
                <path d={d} fill={CYAN} fillOpacity={0.22} stroke={CYAN} strokeWidth={2} />
                {c.us.map((u, j) => {
                  // The line u · x = r, drawn long and clipped.
                  const p = [u[0] * c.r, u[1] * c.r];
                  const t = [-u[1], u[0]];
                  return (
                    <line
                      key={j}
                      x1={px(p[0] - 4 * t[0])}
                      y1={py(p[1] - 4 * t[1])}
                      x2={px(p[0] + 4 * t[0])}
                      y2={py(p[1] + 4 * t[1])}
                      stroke={AMBER}
                      strokeWidth={1.4}
                      strokeDasharray="5 4"
                      strokeOpacity={0.8}
                    />
                  );
                })}
              </g>
              <circle cx={px(0)} cy={py(0)} r={r2(U)} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeDasharray="2 4" />
              <rect x={0} y={0} width={S} height={S} fill="none" stroke="currentColor" strokeOpacity={0.4} />
              {DATA.map(([x, y, cls], i) => (
                <g key={i}>
                  <circle cx={px(x)} cy={py(y)} r={8} fill="none" stroke={PINK} strokeWidth={2.5} opacity={c.wrong[i] ? 1 : 0} />
                  <circle cx={px(x)} cy={py(y)} r={4.5} fill={cls ? CYAN : VIOLET} stroke="currentColor" strokeWidth={0.8} />
                </g>
              ))}
            </svg>
            <div className="grid w-full grid-cols-2 gap-x-4 gap-y-2 text-sm sm:w-48 sm:grid-cols-1 sm:pt-3">
              <div>
                <div className="text-lg font-bold">{`${c.k} hidden neuron${c.k > 1 ? "s" : ""}`}</div>
                <div>{`${c.params} parameters`}</div>
              </div>
              <div>
                <div className="text-lg font-bold">{`${c.right} of ${N}`}</div>
                <div>points right</div>
              </div>
              <div className="col-span-2 text-foreground/75 sm:col-span-1">
                <span className="font-mono">h_j = ReLU(u_j · x − r)</span>
                <br />
                <span className="font-mono">z = 1 − 4 Σ h_j</span>
              </div>
            </div>
          </div>
        );
      }}
    </AnimatedDiagram>
  );
}
