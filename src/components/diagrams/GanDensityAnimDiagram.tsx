"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Real data: mean 4, spread 0.8. The generator's bell moves towards it.
const REAL = { m: 4, s: 0.8 };
const FAKE = [
  { m: 0.4, s: 0.5 },
  { m: 0.4, s: 0.5 },
  { m: 1.7, s: 0.9 },
  { m: 3, s: 1 },
  { m: 4, s: 0.8 },
  { m: 4, s: 0.8 },
];
const bell = (x: number, d: { m: number; s: number }) => Math.exp(-0.5 * ((x - d.m) / d.s) ** 2) / (d.s * Math.sqrt(2 * Math.PI));
/** The best possible discriminator for these two bells. */
const best = (x: number, d: { m: number; s: number }) => {
  const [p, q] = [bell(x, REAL), bell(x, d)];
  return p + q < 1e-12 ? 0.5 : p / (p + q);
};
const at = (i: number) => best(FAKE[i].m, FAKE[i]);
const steps: AnimStep[] = [
  { label: "Blue: how often each value occurs in the real data. Orange: how often the generator makes it. At first they have nothing in common." },
  { label: <>The dashed line is the best discriminator, D(x) = real / (real + fake). At the middle of the fakes it says <b>{at(1).toFixed(2)}</b>: surely fake.</> },
  { label: <>The generator moves to where D is higher. The bells begin to overlap, but at the middle of the fakes D still says {at(2).toFixed(2)}.</> },
  { label: <>Closer. Now D is no longer sure: at the middle of the fakes it says {at(3).toFixed(2)}.</> },
  { label: <>The two bells are the same. The best answer is now <b>0.50 everywhere</b>: the discriminator can only guess.</>, ms: 3000 },
  { label: "This is the goal of the training. The generator now makes values just as often as the real data has them." },
];
const X = (v: number) => 50 + ((v + 1.5) / 8.5) * 900;
const Y = (v: number) => 250 - v * 250;
const GRID = Array.from({ length: 121 }, (_, i) => -1.5 + (i * 8.5) / 120);
const area = (d: { m: number; s: number }) => `M${X(-1.5)} 250 ${GRID.map((x) => `L${X(x)} ${Y(bell(x, d))}`).join(" ")} L${X(7)} 250 Z`;

export function GanDensityAnimDiagram() {
  return (
    <AnimatedDiagram title="What the two networks are looking for, on a line of numbers" steps={steps} ariaLabel="The generator's bell curve moves onto the bell curve of the real data, and the discriminator's line flattens at one half">
      {(s) => (
        <svg viewBox="0 0 1000 300" className="mx-auto h-auto w-full max-w-5xl" fontSize={15}>
          <path d={area(REAL)} fill="#22d3ee" fillOpacity={0.25} stroke="#22d3ee" strokeWidth={3} />
          {FAKE.map((d, i) => (
            <path key={i} d={area(d)} fill="#f59e0b" fillOpacity={0.25} stroke="#f59e0b" strokeWidth={3} opacity={i === s ? 1 : 0} />
          ))}
          <line x1={50} x2={950} y1={250} y2={250} stroke="currentColor" strokeOpacity={0.5} />
          {[0, 2, 4, 6].map((v) => (
            <text key={v} x={X(v)} y={272} textAnchor="middle" fill="currentColor">
              {v}
            </text>
          ))}
          {FAKE.map((d, i) => (
            <polyline key={i} points={GRID.map((x) => `${X(x)},${230 - best(x, d) * 200}`).join(" ")} fill="none" stroke="currentColor" strokeWidth={3} strokeDasharray="9 6" opacity={i === s && s > 0 ? 0.9 : 0} />
          ))}
          <g opacity={s > 0 ? 1 : 0}>
            {[0, 0.5, 1].map((v) => (
              <text key={v} x={958} y={235 - v * 200} fill="currentColor">
                {v}
              </text>
            ))}
            <text x={990} y={14} textAnchor="end" fill="currentColor" fontWeight={700}>
              D(x)
            </text>
          </g>
          <text x={X(4)} y={s === 4 || s === 5 ? 98 : 116} textAnchor="middle" fill="currentColor" fontWeight={700}>
            {s >= 4 ? "real = fake" : "real"}
          </text>
          {s < 4 && (
            <text x={X(FAKE[s].m)} y={Y(bell(FAKE[s].m, FAKE[s])) + 30} textAnchor="middle" fill="currentColor" fontWeight={700}>
              fake
            </text>
          )}
          <text x={50} y={294} fill="currentColor" opacity={0.75}>
            the value x
          </text>
        </svg>
      )}
    </AnimatedDiagram>
  );
}
