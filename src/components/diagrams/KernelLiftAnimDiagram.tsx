"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const A = "#7c5cff";
const B = "#22d3ee";
const AMBER = "#fbbf24";

// Lesson 5: class A at -3, -2, 2, 3 and class B at -1, 0, 1. The new feature x^2 separates them at 2.5.
const PTS = [
  { x: -3, c: A },
  { x: -2, c: A },
  { x: -1, c: B },
  { x: 0, c: B },
  { x: 1, c: B },
  { x: 2, c: A },
  { x: 3, c: A },
];
const T = 2.5;
const CUT = Math.sqrt(T);
const fmt = (v: number) => String(Number(v.toFixed(2))).replace("-", "\u2212");

const U = 70;
const H = 24;
const AXIS = 262;
const px = (x: number) => Math.round(300 + x * U);
const lift = (x: number) => Math.round(x * x * H);
const LINE_Y = AXIS - Math.round(T * H);

const parabola = Array.from({ length: 67 }, (_, k) => {
  const x = -3.3 + k * 0.1;
  return `${k === 0 ? "M" : "L"}${px(x)},${AXIS - lift(x)}`;
}).join(" ");

const steps: AnimStep[] = [
  { label: "Class A sits at −3, −2, 2 and 3, class B at −1, 0 and 1. No single threshold on this line separates them.", ms: 2600 },
  { label: "Add a second feature, x². Each point rises to the height x²: class B to 0 or 1, class A to 4 or 9.", ms: 2600 },
  { label: `Now the straight line x² = ${fmt(T)} separates the classes: class B lies below it, class A above.`, ms: 2600 },
  { label: `The line crosses the curve at x = ${fmt(-CUT)} and x = ${fmt(CUT)}.`, ms: 2400 },
  { label: `Back on the number line, the straight line has become two cuts: between ${fmt(-CUT)} and ${fmt(CUT)} is class B, outside is class A.`, ms: 3200 },
];

/** The idea behind the kernel trick: a new feature x² makes 1D data that no threshold separates separable by a line. */
export function KernelLiftAnimDiagram() {
  return (
    <AnimatedDiagram
      title="A new feature turns a curve into a straight line"
      size="md"
      steps={steps}
      ariaLabel={`Animation: on a number line, class A points at −3, −2, 2 and 3 surround class B points at −1, 0 and 1. Each point rises to the height x squared. The horizontal line x squared = 2.5 then separates them. It crosses the curve at ${fmt(-CUT)} and ${fmt(CUT)}, so on the number line class B lies between these two cuts.`}
      caption="A straight boundary in the bigger space is a curved one, here two cuts, in the original space. The kernel trick gets the same result without building the new feature."
    >
      {(s) => {
        const up = s >= 1 && s <= 3;
        return (
          <svg viewBox="0 0 600 300" className="mx-auto h-auto w-full max-w-[40rem]">
            {/* class B region on the number line */}
            <rect x={px(-CUT)} y={AXIS - 14} width={px(CUT) - px(-CUT)} height={28} rx={6} fill={B} fillOpacity={0.2} stroke={B} strokeWidth={1.5} opacity={s === 4 ? 1 : 0} />
            <path d={parabola} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="5 5" opacity={s >= 1 ? 1 : 0} />
            <text x={px(2.75) + 12} y={AXIS - lift(2.75) + 4} fontSize={14} fill="currentColor" opacity={s >= 1 ? 0.7 : 0}>
              height = x²
            </text>

            {/* the separating line in the lifted space */}
            <g opacity={s >= 2 && s <= 3 ? 1 : s === 4 ? 0.25 : 0}>
              <line x1={px(-3.6)} x2={px(3.6)} y1={LINE_Y} y2={LINE_Y} stroke={AMBER} strokeWidth={3} />
              <text x={px(-3.6)} y={LINE_Y - 8} fontSize={14} fontWeight={700} fill="currentColor">
                {`x² = ${fmt(T)}`}
              </text>
            </g>

            {/* the two cuts */}
            <g opacity={s >= 3 ? 1 : 0}>
              {[-CUT, CUT].map((c) => (
                <g key={c}>
                  <line x1={px(c)} x2={px(c)} y1={LINE_Y} y2={AXIS + 16} stroke={AMBER} strokeWidth={2.5} strokeDasharray="6 4" />
                  <text x={px(c)} y={AXIS - 22} textAnchor="middle" fontSize={14} fontWeight={700} fill="currentColor" opacity={s === 4 ? 1 : 0}>
                    {fmt(c)}
                  </text>
                </g>
              ))}
            </g>

            {/* number line */}
            <line x1={px(-3.6)} x2={px(3.6)} y1={AXIS} y2={AXIS} stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.5} />
            {[-3, -2, -1, 0, 1, 2, 3].map((x) => (
              <g key={x}>
                <line x1={px(x)} x2={px(x)} y1={AXIS - 4} y2={AXIS + 4} stroke="currentColor" strokeOpacity={0.4} />
                <text x={px(x)} y={AXIS + 30} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.6}>
                  {fmt(x)}
                </text>
              </g>
            ))}

            {PTS.map((p) => (
              <g key={p.x} style={{ transform: `translate(${px(p.x)}px, ${AXIS - (up ? lift(p.x) : 0)}px)` }}>
                <circle cx={0} cy={0} r={10} fill={p.c} stroke="currentColor" strokeWidth={1.2} />
                <text x={16} y={5} fontSize={13} fill="currentColor" opacity={up ? 0.8 : 0}>
                  {String(p.x * p.x)}
                </text>
              </g>
            ))}

            <g fontSize={14} fill="currentColor" opacity={0.75}>
              <circle cx={232} cy={20} r={7} fill={A} />
              <text x={244} y={25}>class A</text>
              <circle cx={322} cy={20} r={7} fill={B} />
              <text x={334} y={25}>class B</text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
