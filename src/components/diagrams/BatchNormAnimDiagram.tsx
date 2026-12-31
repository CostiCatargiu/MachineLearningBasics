"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// A mini-batch of 4 values of one channel, normalized and then rescaled with gamma = 2 and beta = 1.
const Z = [2, 4, 6, 8];
const EPS = 1e-5;
const MU = Z.reduce((a, b) => a + b, 0) / Z.length;
const VAR = Z.reduce((a, b) => a + (b - MU) ** 2, 0) / Z.length;
const SD = Math.sqrt(VAR + EPS);
const GAMMA = 2;
const BETA = 1;
const centred = Z.map((z) => z - MU);
const normed = centred.map((c) => c / SD);
const scaled = normed.map((n) => GAMMA * n);
const shifted = scaled.map((v) => v + BETA);

const stages = [Z, Z, centred, normed, scaled, shifted];
const f3 = (v: number) => {
  const s = Math.abs(v) < 5e-4 ? "0" : String(+v.toFixed(3));
  return s.startsWith("-") ? `−${s.slice(1)}` : s;
};
const list = (a: number[]) => a.map(f3).join(", ");

const steps: AnimStep[] = [
  { label: <>A mini-batch gives one channel 4 values: {list(Z)}. Their scale depends on all the layers before.</>, ms: 2400 },
  { label: <>Their mean is μ = {MU} and their variance is σ² = (9 + 1 + 1 + 9) / 4 = {VAR}.</> },
  { label: <>Subtract the mean: {list(centred)}. The values are now centred on 0.</> },
  { label: <>Divide by √(σ² + ε) ≈ {SD.toFixed(3)}: {list(normed)}. Mean 0, variance 1.</>, ms: 2400 },
  { label: <>Multiply by the learned scale γ = {GAMMA}: {list(scaled)}.</> },
  { label: <>Add the learned shift β = {BETA}: {list(shifted)}. The network chooses γ and β, so it can undo the normalization if that helps.</>, ms: 3200 },
];

const COLORS = ["#7c5cff", "#22d3ee", "#f472b6", "#fbbf24"];
const X0 = 330; // x of value 0
const UNIT = 32; // SVG units per 1.0
const AXIS_Y = 92;

/** Batch normalization of four values on a number line: subtract the mean, divide by the standard deviation, scale by gamma, shift by beta. */
export function BatchNormAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="Batch normalization, step by step"
      size="md"
      steps={steps}
      ariaLabel={`Animation of batch normalization on four values ${list(Z)}. The mean ${MU} is subtracted, the result is divided by ${SD.toFixed(3)}, giving ${list(normed)}, then multiplied by gamma ${GAMMA} and shifted by beta ${BETA}, giving ${list(shifted)}.`}
    >
      {(s) => {
        const vals = stages[s];
        return (
          <svg viewBox="0 0 640 150" className="mx-auto h-auto w-full">
            <line x1={20} y1={AXIS_Y} x2={620} y2={AXIS_Y} stroke="currentColor" strokeOpacity={0.5} />
            {Array.from({ length: 19 }, (_, i) => i - 9).map((t) => (
              <g key={t}>
                <line x1={X0 + t * UNIT} y1={AXIS_Y - 4} x2={X0 + t * UNIT} y2={AXIS_Y + 4} stroke="currentColor" strokeOpacity={t === 0 ? 0.8 : 0.35} />
                {t % 2 === 0 && (
                  <text x={X0 + t * UNIT} y={AXIS_Y + 22} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.7}>
                    {t < 0 ? `−${-t}` : t}
                  </text>
                )}
              </g>
            ))}
            <line
              x1={X0}
              y1={AXIS_Y - 16}
              x2={X0}
              y2={AXIS_Y + 16}
              stroke="#34d399"
              strokeWidth={2.5}
              opacity={s >= 1 ? 1 : 0}
              style={{ transform: `translate(${(s === 1 ? MU : s === 5 ? BETA : 0) * UNIT}px, 0px)` }}
            />
            <text x={X0} y={AXIS_Y + 42} textAnchor="middle" fontSize={13} fill="currentColor" opacity={s >= 1 ? 0.85 : 0} style={{ transform: `translate(${(s === 1 ? MU : s === 5 ? BETA : 0) * UNIT}px, 0px)` }}>
              {`mean ${s === 1 ? MU : s === 5 ? BETA : 0}`}
            </text>
            {vals.map((v, i) => (
              <g key={i} style={{ transform: `translate(${v * UNIT}px, 0px)` }}>
                <circle cx={X0} cy={AXIS_Y} r={9} fill={COLORS[i]} fillOpacity={0.8} stroke={COLORS[i]} />
              </g>
            ))}
            {vals.map((v, i) => (
              <text
                key={`t${i}`}
                x={X0}
                y={AXIS_Y - 18 - (i % 2) * 16}
                textAnchor="middle"
                fontSize={13}
                fontWeight={600}
                fill="currentColor"
                style={{ transform: `translate(${v * UNIT}px, 0px)` }}
              >
                {f3(v)}
              </text>
            ))}
            <text x={20} y={140} fontSize={13} fill="currentColor" opacity={0.75}>
              {["raw values z", "find the mean", "z − μ", "(z − μ) / √(σ² + ε)", "γ · ẑ", "γ · ẑ + β"][s]}
            </text>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
