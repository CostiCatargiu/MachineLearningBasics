"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The 5 houses of lessons 2 and 3: area (m²) and price (thousand euros).
const XS = [50, 80, 120, 65, 95];
const YS = [150, 240, 330, 200, 270];
const N = XS.length;
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const XM = mean(XS);
const YM = mean(YS);
const W_BEST = XS.reduce((s, x, i) => s + (x - XM) * (YS[i] - YM), 0) / XS.reduce((s, x) => s + (x - XM) ** 2, 0);
const B_BEST = YM - W_BEST * XM;

const LINES = [
  { w: 2.5, b: 30, name: "guess" },
  { w: W_BEST, b: B_BEST, name: "best" },
];
const fit = LINES.map(({ w, b }) => {
  const pred = XS.map((x) => w * x + b);
  const res = YS.map((y, i) => y - pred[i]);
  const sq = res.map((r) => r * r);
  const sum = sq.reduce((s, v) => s + v, 0);
  return { pred, res, sq, sum, mse: sum / N };
});

const fmt = (v: number, d = 2) => String(Number(v.toFixed(d))).replace("-", "\u2212");
const g = fit[0];

// Step k: 0 intro, 1..5 one house each, 6 the sum, 7 the mean, 8 the best line.
const steps: AnimStep[] = [
  { label: `A guessed line, ŷ = 2.5x + 30, through the 5 houses. How good is it? Measure it house by house.`, ms: 2800 },
  ...XS.map((x, i) => ({
    label: `House ${i + 1}, ${x} m²: the line predicts 2.5 · ${x} + 30 = ${fmt(g.pred[i])}, the price is ${YS[i]}, so r = ${YS[i]} − ${fmt(g.pred[i])} = ${fmt(g.res[i])} and r² = ${fmt(g.sq[i])}.`,
    ms: 3400,
  })),
  { label: `Add the squares: ${g.sq.map((v) => fmt(v)).join(" + ")} = ${fmt(g.sum)}. Notice that house 2 alone gives more than half.`, ms: 3400 },
  { label: `Divide by the ${N} houses: MSE = ${fmt(g.sum)} / ${N} = ${fmt(g.mse)}. That one number scores the whole line.`, ms: 3200 },
  {
    label: `The best line from the formula, ŷ ≈ ${fmt(W_BEST, 3)}x + ${fmt(B_BEST)}: the squares are ${fit[1].sq.map((v) => fmt(v, 1)).join(", ")}, and the MSE drops to ${fmt(fit[1].mse)}.`,
    ms: 4400,
  },
];

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";

const r2 = (v: number) => Math.round(v * 100) / 100;
const px = (x: number) => r2(58 + ((x - 40) / 90) * 250);
const py = (y: number) => r2(262 - ((y - 120) / 230) * 236);
const BAR_X = 452;
const BAR_W = 140;
const BAR_MAX = 100;
const ROW0 = 58;
const ROW_H = 30;

/** The mean squared error built house by house: residual, square, sum, divide by n; then the same for the best line. */
export function MseBuildAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="Building the mean squared error"
      size="md"
      steps={steps}
      ariaLabel={`Animation on 5 houses. For the guessed line 2.5 x + 30 the residuals are ${g.res.map((v) => fmt(v)).join(", ")}, their squares ${g.sq.map((v) => fmt(v)).join(", ")}, the sum ${fmt(g.sum)} and the mean squared error ${fmt(g.mse)}. For the best line the mean squared error is ${fmt(fit[1].mse)}.`}
      caption="Pink lines are the residuals r = y − ŷ. Each bar on the right is one squared residual; the MSE is their average."
    >
      {(s) => {
        const best = s === steps.length - 1;
        const f = fit[best ? 1 : 0];
        const L = LINES[best ? 1 : 0];
        const shown = best ? N : Math.min(Math.max(s, 0), N);
        const current = !best && s >= 1 && s <= N ? s - 1 : -1;
        const showSum = s >= N + 1;
        const showMse = s >= N + 2;
        const x0 = px(40);
        const y0 = py(L.w * 40 + L.b);
        const dx = px(130) - x0;
        const dy = py(L.w * 130 + L.b) - y0;
        const angle = r2((Math.atan2(dy, dx) * 180) / Math.PI);
        const len = r2(Math.hypot(dx, dy));
        return (
          <svg viewBox="0 0 640 300" className="mx-auto h-auto w-full max-w-[40rem]">
            <defs>
              <clipPath id="mb-clip">
                <rect x={px(40)} y={py(350)} width={px(130) - px(40)} height={py(120) - py(350)} />
              </clipPath>
            </defs>
            {/* axes */}
            <g stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.5}>
              <line x1={px(40)} x2={px(130)} y1={py(120)} y2={py(120)} />
              <line x1={px(40)} x2={px(40)} y1={py(120)} y2={py(350)} />
            </g>
            <g fill="currentColor" fontSize={14} opacity={0.7} textAnchor="middle">
              {[50, 80, 110].map((v) => (
                <text key={v} x={px(v)} y={py(120) + 18}>
                  {v}
                </text>
              ))}
              {[150, 250, 350].map((v) => (
                <text key={v} x={px(40) - 6} y={py(v) + 5} textAnchor="end">
                  {v}
                </text>
              ))}
              <text x={px(128)} y={py(120) - 8} textAnchor="end">
                area (m²)
              </text>
              <text x={px(40) + 6} y={py(350) + 12} textAnchor="start">
                price
              </text>
            </g>

            {/* residuals and line */}
            <g clipPath="url(#mb-clip)">
              {XS.map((x, i) => {
                const top = py(Math.max(f.pred[i], YS[i]));
                const h = Math.max(py(Math.min(f.pred[i], YS[i])) - top, 0.01);
                return (
                  <line
                    key={x}
                    x1={0}
                    y1={0}
                    x2={0}
                    y2={1}
                    stroke={PINK}
                    strokeWidth={i === current ? 5 : 3}
                    vectorEffect="non-scaling-stroke"
                    opacity={i < shown ? 0.9 : 0}
                    style={{ transformOrigin: "0 0", transform: `translate(${px(x)}px, ${top}px) scale(1, ${r2(h)})` }}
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
            {XS.map((x, i) => (
              <circle key={x} cx={px(x)} cy={py(YS[i])} r={i === current ? 7.5 : 5.5} fill={CYAN} fillOpacity={0.4} stroke={CYAN} strokeWidth={2} />
            ))}
            <text x={px(42)} y={py(350) + 34} fill={VIOLET} fontSize={15} fontWeight={700}>
              {best ? `best: ŷ ≈ ${fmt(W_BEST, 3)}x + ${fmt(B_BEST)}` : "guess: ŷ = 2.5x + 30"}
            </text>

            {/* table of residuals and squares */}
            <g fill="currentColor" fontSize={14}>
              <text x={340} y={ROW0 - 14} opacity={0.75}>
                r
              </text>
              <text x={392} y={ROW0 - 14} opacity={0.75}>
                r²
              </text>
              {XS.map((x, i) => {
                const y = ROW0 + i * ROW_H;
                const on = i < shown;
                return (
                  <g key={x} opacity={on ? 1 : 0.15}>
                    <text x={340} y={y + 15} fontWeight={i === current ? 700 : 400}>
                      {on ? fmt(f.res[i], 1) : "?"}
                    </text>
                    <text x={392} y={y + 15} fontWeight={i === current ? 700 : 400}>
                      {on ? fmt(f.sq[i], 1) : "?"}
                    </text>
                    <rect x={BAR_X} y={y + 2} width={BAR_W} height={18} rx={3} fill="currentColor" fillOpacity={0.05} />
                    <rect
                      x={0}
                      y={y + 2}
                      width={1}
                      height={18}
                      rx={0}
                      fill={PINK}
                      fillOpacity={0.45}
                      style={{ transformOrigin: "0 0", transform: `translate(${BAR_X}px, 0px) scale(${r2(Math.max((on ? f.sq[i] : 0) / BAR_MAX, 0.001) * BAR_W)}, 1)` }}
                    />
                  </g>
                );
              })}
              <text x={BAR_X + BAR_W} y={ROW0 - 14} textAnchor="end" opacity={0.6} fontSize={13}>
                {`bar: r², up to ${BAR_MAX}`}
              </text>
              <line x1={334} x2={632} y1={ROW0 + N * ROW_H + 4} y2={ROW0 + N * ROW_H + 4} stroke="currentColor" strokeOpacity={0.3} />
              <text x={340} y={ROW0 + N * ROW_H + 30} fontSize={16} opacity={showSum ? 1 : 0}>
                {`sum of r² = ${fmt(f.sum, 1)}`}
              </text>
              <text x={340} y={ROW0 + N * ROW_H + 58} fontSize={17} fontWeight={700} fill={best ? "#34d399" : AMBER} opacity={showMse ? 1 : 0}>
                {`MSE = ${fmt(f.sum, 1)} / ${N} = ${fmt(f.mse)}`}
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
