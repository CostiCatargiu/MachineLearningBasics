"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The 5 houses of lesson 2: area in m² and price in thousand euros.
const AREA = [50, 80, 120, 65, 95];
const PRICE = [150, 240, 330, 200, 270];
const N = AREA.length;
const XM = AREA.reduce((s, v) => s + v, 0) / N;
const YM = PRICE.reduce((s, v) => s + v, 0) / N;
const W_BEST = AREA.reduce((s, x, i) => s + (x - XM) * (PRICE[i] - YM), 0) / AREA.reduce((s, x) => s + (x - XM) ** 2, 0);

// For each slope w, the best b puts the line through the point of the means.
const bFor = (w: number) => YM - w * XM;
const mse = (w: number) => AREA.reduce((s, x, i) => s + (PRICE[i] - (w * x + bFor(w))) ** 2, 0) / N;

const TRIED = [1, 1.5, 2, 4, 3.5, 3, W_BEST];
const f2 = (v: number) => v.toFixed(2);
const f1 = (v: number) => v.toFixed(1);
// Rounded, so the server and the browser write the same transform text (no hydration mismatch).
const r3 = (v: number) => Math.round(v * 1000) / 1000;

const steps: AnimStep[] = TRIED.map((w, i) => {
  const best = i === TRIED.length - 1;
  const tail = `w = ${f2(w)}, b = ${f1(bFor(w))}: the MSE is ${f1(mse(w))}.`;
  let label: string;
  if (i === 0) label = `Try a shallow line through the point of the means (${XM}, ${YM}). ${tail}`;
  else if (best) label = `The bottom of the curve: w = ${f2(w)} and b = ${f1(bFor(w))} give the smallest MSE, ${f1(mse(w))}. This is the line the formula finds.`;
  else if (w > TRIED[i - 1] && w <= 2) label = `Steeper, closer to the points. ${tail}`;
  else if (w === 4) label = `Far too steep: the errors grow fast because they are squared. ${tail}`;
  else label = `Less steep again. ${tail}`;
  return { label, ms: best ? 3600 : 2400 };
});

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";

// Left panel: the houses and the line.
const sx = (a: number) => 52 + ((a - 40) / 90) * 236;
const sy = (p: number) => 206 - ((p - 120) / 240) * 186;
// Right panel: MSE against w.
const W_LO = 0.8;
const W_HI = 4.2;
const L_HI = 1800;
const cx = (w: number) => 52 + ((w - W_LO) / (W_HI - W_LO)) * 236;
const cy = (l: number) => 206 - (l / L_HI) * 186;
const CURVE = Array.from({ length: 69 }, (_, i) => W_LO + (i * (W_HI - W_LO)) / 68)
  .map((w, i) => `${i ? "L" : "M"}${cx(w).toFixed(1)},${cy(mse(w)).toFixed(1)}`)
  .join(" ");

const LINE_LEN = 420;

/** Trying slopes for the house-price line: the squared errors and the MSE curve, down to the best line. */
export function BestLineAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Searching for the best line"
      size="md"
      steps={steps}
      ariaLabel={`Animation on 5 houses: lines with slopes ${TRIED.map(f2).join(", ")} are drawn through the point of the means. The mean squared errors are ${TRIED.map((w) => f1(mse(w))).join(", ")}. On the right they trace a U-shaped curve whose lowest point, w = ${f2(W_BEST)} and b = ${f1(bFor(W_BEST))}, is the best line.`}
      caption="Left: the 5 houses, the line and its errors in pink. Right: the MSE for every slope. Each tried slope leaves a dot on the curve."
    >
      {(s) => {
        const w = TRIED[s];
        const b = bFor(w);
        const angle = (Math.atan2(sy(YM + w * 10) - sy(YM), sx(XM + 10) - sx(XM)) * 180) / Math.PI;
        const best = s === TRIED.length - 1;
        return (
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
            <svg viewBox="0 0 300 236" className="h-auto w-full max-w-[19rem] sm:w-[48%]" role="img" aria-label="House prices against area with the current line">
              <defs>
                <clipPath id="bl-clip">
                  <rect x={sx(40)} y={sy(360)} width={sx(130) - sx(40)} height={sy(120) - sy(360)} />
                </clipPath>
              </defs>
              <g stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.5}>
                <line x1={sx(40)} x2={sx(130)} y1={sy(120)} y2={sy(120)} />
                <line x1={sx(40)} x2={sx(40)} y1={sy(120)} y2={sy(360)} />
              </g>
              <g fill="currentColor" fontSize={14} opacity={0.7}>
                {[50, 80, 110].map((a) => (
                  <text key={a} x={sx(a)} y={sy(120) + 18} textAnchor="middle">
                    {a}
                  </text>
                ))}
                {[150, 250, 350].map((p) => (
                  <text key={p} x={sx(40) - 6} y={sy(p) + 5} textAnchor="end">
                    {p}
                  </text>
                ))}
                <text x={sx(130)} y={sy(120) + 18} textAnchor="end">
                  m²
                </text>
              </g>
              <text x={sx(40) + 8} y={16} fill="currentColor" fontSize={15} fontWeight={600}>
                {`price = ${f2(w)} × area ${b < 0 ? "−" : "+"} ${f1(Math.abs(b))}`}
              </text>
              <g clipPath="url(#bl-clip)">
                {AREA.map((a, i) => {
                  const pred = w * a + b;
                  const top = sy(Math.max(pred, PRICE[i]));
                  const height = sy(Math.min(pred, PRICE[i])) - top;
                  return (
                    <line
                      key={a}
                      x1={0}
                      y1={0}
                      x2={0}
                      y2={1}
                      stroke={PINK}
                      strokeWidth={3}
                      vectorEffect="non-scaling-stroke"
                      style={{ transformOrigin: "0 0", transform: `translate(${r3(sx(a))}px, ${r3(top)}px) scale(1, ${r3(Math.max(height, 0.01))})` }}
                    />
                  );
                })}
                <line
                  x1={-LINE_LEN / 2}
                  y1={0}
                  x2={LINE_LEN / 2}
                  y2={0}
                  stroke={best ? AMBER : VIOLET}
                  strokeWidth={3}
                  style={{ transformOrigin: "center", transform: `translate(${r3(sx(XM))}px, ${r3(sy(YM))}px) rotate(${r3(angle)}deg)` }}
                />
              </g>
              {AREA.map((a, i) => (
                <circle key={a} cx={sx(a)} cy={sy(PRICE[i])} r={5.5} fill={CYAN} fillOpacity={0.35} stroke={CYAN} strokeWidth={2} />
              ))}
              <circle cx={sx(XM)} cy={sy(YM)} r={4} fill="currentColor" opacity={0.8} />
            </svg>

            <svg viewBox="0 0 300 236" className="h-auto w-full max-w-[19rem] sm:w-[48%]" role="img" aria-label="Mean squared error against the slope w">
              <g stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.5}>
                <line x1={cx(W_LO)} x2={cx(W_HI)} y1={cy(0)} y2={cy(0)} />
                <line x1={cx(W_LO)} x2={cx(W_LO)} y1={cy(0)} y2={cy(L_HI)} />
              </g>
              <g fill="currentColor" fontSize={14} opacity={0.7}>
                {[1, 2, 3, 4].map((v) => (
                  <text key={v} x={cx(v)} y={cy(0) + 18} textAnchor="middle">
                    {v}
                  </text>
                ))}
                {[0, 500, 1000, 1500].map((v) => (
                  <text key={v} x={cx(W_LO) - 6} y={cy(v) + 5} textAnchor="end">
                    {v}
                  </text>
                ))}
                <text x={cx(W_HI)} y={cy(0) - 8} textAnchor="end">
                  slope w
                </text>
              </g>
              <path d={CURVE} fill="none" stroke={VIOLET} strokeWidth={2.5} strokeOpacity={0.7} />
              {TRIED.map((tw, i) => (
                <circle key={i} cx={cx(tw)} cy={cy(mse(tw))} r={4} fill={i === TRIED.length - 1 ? AMBER : VIOLET} opacity={i < s ? 0.6 : 0} />
              ))}
              <circle
                cx={0}
                cy={0}
                r={7}
                fill={best ? AMBER : PINK}
                stroke={best ? AMBER : PINK}
                strokeWidth={2}
                style={{ transform: `translate(${r3(cx(w))}px, ${r3(cy(mse(w)))}px)` }}
              />
              <text x={cx(W_LO) + 8} y={16} fill="currentColor" fontSize={15} fontWeight={600}>
                {`MSE = ${f1(mse(w))}`}
              </text>
            </svg>
          </div>
        );
      }}
    </AnimatedDiagram>
  );
}
