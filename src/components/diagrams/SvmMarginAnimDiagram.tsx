"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const A = "#7c5cff";
const B = "#22d3ee";
const AMBER = "#fbbf24";

type Pt = { x: number; c: "A" | "B"; hidden?: boolean };
type State = { pts: Pt[]; boundary: number; best: boolean; showScore: boolean };

const base: Pt[] = [
  { x: 1, c: "A" },
  { x: 2, c: "A" },
  { x: 3, c: "A" },
  { x: 6, c: "B" },
  { x: 7, c: "B" },
  { x: 9, c: "B" },
  { x: 4, c: "B", hidden: true },
];
const moved = base.map((p, i) => (i === 0 ? { ...p, x: 0 } : i === 5 ? { ...p, x: 10 } : p));
const withNew = moved.map((p) => (p.hidden ? { ...p, hidden: false } : p));

const STATES: State[] = [
  { pts: base, boundary: 3.5, best: false, showScore: false },
  { pts: base, boundary: 3.5, best: false, showScore: false },
  { pts: base, boundary: 5.5, best: false, showScore: false },
  { pts: base, boundary: 4.5, best: true, showScore: false },
  { pts: base, boundary: 4.5, best: true, showScore: true },
  { pts: moved, boundary: 4.5, best: true, showScore: false },
  { pts: withNew, boundary: 3.5, best: true, showScore: false },
];

/** The margin of a boundary: twice the distance to the closest visible point. */
function margin(s: State) {
  const vis = s.pts.filter((p) => !p.hidden);
  const d = Math.min(...vis.map((p) => Math.abs(p.x - s.boundary)));
  return { lo: s.boundary - d, hi: s.boundary + d, width: 2 * d, support: vis.filter((p) => Math.abs(Math.abs(p.x - s.boundary) - d) < 1e-9).map((p) => p.x) };
}

const fmt = (v: number) => String(Number(v.toFixed(2)));
const m = STATES.map(margin);

const steps: AnimStep[] = [
  { label: "Class A sits at 1, 2 and 3, class B at 6, 7 and 9. Any threshold between 3 and 6 separates them. Which one is best?", ms: 2600 },
  { label: `A boundary at 3.5 works, but point 3 is only 0.5 away: the empty band around it, the margin, is just ${fmt(m[1].width)} wide.` },
  { label: `At 5.5 the margin is again only ${fmt(m[2].width)} wide, because point 6 is 0.5 away.` },
  { label: `Halfway between 3 and 6, at 4.5, the margin is ${fmt(m[3].width)} wide: the widest possible. Points 3 and 6 touch it: they are the support vectors.`, ms: 2800 },
  { label: "The SVM score f(x) = (2/3)x − 3 gives −1 at point 3, 0 at the boundary and +1 at point 6. Its sign is the class.", ms: 3000 },
  { label: "Move point 1 to 0 and point 9 to 10. The boundary does not move: only the support vectors decide it.", ms: 2600 },
  { label: `A new class B point arrives at 4, inside the margin. It becomes a support vector, and the widest margin shrinks to ${fmt(m[6].width)}, centred at ${fmt(m[6].lo + m[6].width / 2)}.`, ms: 3200 },
];

const U = 50;
const px = (x: number) => 45 + x * U;
const AXIS = 120;

/** The widest margin on a number line: candidate boundaries, the support vectors, and what moves the boundary. */
export function SvmMarginAnimDiagram() {
  return (
    <AnimatedDiagram
      title="The widest margin, on a number line"
      size="md"
      steps={steps}
      ariaLabel="Animation: class A points at 1, 2, 3 and class B points at 6, 7, 9 on a number line. A boundary at 3.5 or 5.5 has a margin of 1. The boundary at 4.5 has the widest margin, 3, touching the support vectors 3 and 6. The SVM score (2/3)x − 3 is −1 at 3 and +1 at 6. Moving points 1 and 9 outward changes nothing. A new B point at 4 becomes a support vector and the boundary moves to 3.5 with a margin of 1."
      caption="An SVM chooses the boundary with the widest margin. Points away from the margin have no influence on it."
    >
      {(s) => {
        const st = STATES[s];
        const mg = m[s];
        return (
          <svg viewBox="0 0 600 200" className="mx-auto h-auto w-full max-w-[40rem]">
            {/* margin band, a unit-wide rect scaled to the margin */}
            <rect
              x={0}
              y={AXIS - 46}
              width={U}
              height={92}
              fill={st.best ? AMBER : "currentColor"}
              fillOpacity={st.best ? 0.2 : 0.1}
              style={{ transform: `translate(${px(mg.lo)}px, 0px) scaleX(${mg.width.toFixed(3)})` }}
            />
            <line x1={px(0) - 10} x2={px(10) + 10} y1={AXIS} y2={AXIS} stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.5} />
            {Array.from({ length: 11 }, (_, x) => (
              <g key={x}>
                <line x1={px(x)} x2={px(x)} y1={AXIS - 4} y2={AXIS + 4} stroke="currentColor" strokeOpacity={0.4} />
                <text x={px(x)} y={AXIS + 30} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.55}>
                  {x}
                </text>
              </g>
            ))}
            {/* the boundary */}
            <g style={{ transform: `translate(${px(st.boundary)}px, 0px)` }}>
              <line x1={0} x2={0} y1={AXIS - 56} y2={AXIS + 46} stroke={st.best ? AMBER : "currentColor"} strokeWidth={3} strokeOpacity={0.9} />
              <text x={0} y={AXIS - 62} textAnchor="middle" fontSize={14} fontWeight={700} fill="currentColor">
                {`boundary ${fmt(st.boundary)}`}
              </text>
            </g>
            <text x={300} y={22} textAnchor="middle" fontSize={15} fill="currentColor" fontWeight={600}>
              {`margin = ${fmt(mg.width)}`}
            </text>
            {st.pts.map((p, i) => {
              const sv = mg.support.includes(p.x) && !p.hidden;
              return (
                <g key={i} style={{ transform: `translate(${px(p.x)}px, ${AXIS}px)` }} opacity={p.hidden ? 0 : 1}>
                  <circle cx={0} cy={0} r={15} fill="none" stroke="currentColor" strokeWidth={2} opacity={sv ? 0.9 : 0} />
                  <circle cx={0} cy={0} r={9} fill={p.c === "A" ? A : B} stroke="currentColor" strokeWidth={1.2} />
                </g>
              );
            })}
            <g fontSize={13} fill="currentColor" textAnchor="middle" opacity={st.showScore ? 0.95 : 0}>
              <text x={px(3)} y={AXIS + 50}>f = −1</text>
              <text x={px(4.5)} y={AXIS + 50}>f = 0</text>
              <text x={px(6)} y={AXIS + 50}>f = +1</text>
            </g>
            <g fontSize={13} fill="currentColor" opacity={0.7}>
              <circle cx={30} cy={190} r={6} fill={A} />
              <text x={41} y={194}>class A</text>
              <circle cx={110} cy={190} r={6} fill={B} />
              <text x={121} y={194}>class B</text>
              <circle cx={200} cy={190} r={8} fill="none" stroke="currentColor" strokeWidth={1.5} />
              <text x={213} y={194}>support vector</text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
