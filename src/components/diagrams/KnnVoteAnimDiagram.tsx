"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const A = "#7c5cff";
const B = "#22d3ee";
const AMBER = "#fbbf24";

type P = { x: number; y: number; c: "A" | "B" };
const POINTS: P[] = [
  { x: 6, y: 5, c: "A" },
  { x: 5.5, y: 6.5, c: "A" },
  { x: 7.5, y: 6.5, c: "A" },
  { x: 8, y: 4.5, c: "A" },
  { x: 7, y: 8.2, c: "A" },
  { x: 8.6, y: 7.2, c: "A" },
  { x: 4.2, y: 4.2, c: "B" },
  { x: 3.5, y: 5.8, c: "B" },
  { x: 5.8, y: 3.4, c: "B" },
  { x: 2.5, y: 3, c: "B" },
  { x: 2, y: 6, c: "B" },
  { x: 3.2, y: 1.8, c: "B" },
  { x: 1.6, y: 3.9, c: "B" },
];
const Q = { x: 5, y: 5 };
const ranked = POINTS.map((p) => ({ ...p, d: Math.hypot(p.x - Q.x, p.y - Q.y) })).sort((a, b) => a.d - b.d);
const f2 = (v: number) => v.toFixed(2);
const votes = (k: number) => {
  const a = ranked.slice(0, k).filter((p) => p.c === "A").length;
  return { a, b: k - a, win: a > k - a ? "A" : "B" };
};
const v3 = votes(3);
const v5 = votes(5);

type S = { shown: number; radius: number; k: number; vote: boolean };
const STATES: S[] = [
  { shown: 0, radius: 0, k: 3, vote: false },
  { shown: 1, radius: ranked[0].d, k: 3, vote: false },
  { shown: 2, radius: ranked[1].d, k: 3, vote: false },
  { shown: 3, radius: ranked[2].d, k: 3, vote: false },
  { shown: 3, radius: ranked[2].d, k: 3, vote: true },
  { shown: 5, radius: ranked[4].d, k: 5, vote: false },
  { shown: 5, radius: ranked[4].d, k: 5, vote: true },
];

const steps: AnimStep[] = [
  { label: "A new point arrives at (5, 5). Its class is unknown. k-NN looks at the training points closest to it.", ms: 2400 },
  { label: `The circle grows from the new point. The 1st neighbour is class ${ranked[0].c}, at distance ${f2(ranked[0].d)}.` },
  { label: `The 2nd neighbour is class ${ranked[1].c}, at distance ${f2(ranked[1].d)}.` },
  { label: `The 3rd neighbour is class ${ranked[2].c}, at distance ${f2(ranked[2].d)}. With k = 3 the circle stops here.` },
  { label: `Vote with k = 3: ${v3.a} for A, ${v3.b} for B. The new point is class ${v3.win}.`, ms: 2600 },
  { label: `With k = 5 the circle grows to ${f2(ranked[4].d)} and takes in two more points, both class ${ranked[3].c}.`, ms: 2200 },
  { label: `Vote with k = 5: ${v5.a} for A, ${v5.b} for B. The same point is now class ${v5.win}: the answer depends on k.`, ms: 3200 },
];

const U = 28;
const px = (x: number) => 16 + x * U;
const py = (y: number) => 310 - y * U;
const color = (c: "A" | "B") => (c === "A" ? A : B);

/** A new point, a circle growing around it, the k nearest neighbours lighting up and voting, for k = 3 and k = 5. */
export function KnnVoteAnimDiagram() {
  return (
    <AnimatedDiagram
      title="k-nearest neighbours: measure, pick, vote"
      size="md"
      steps={steps}
      ariaLabel={`Animation: a new point at (5, 5) among violet class A and cyan class B points. A circle grows around it and its nearest neighbours light up: A at ${f2(ranked[0].d)}, B at ${f2(ranked[1].d)}, A at ${f2(ranked[2].d)}. With k = 3 the vote is 2 to 1 for A. With k = 5 two more B points join at ${f2(ranked[3].d)} and ${f2(ranked[4].d)}, and the vote is 3 to 2 for B.`}
      caption="k-NN does no training: it stores the points, and at prediction time it measures, picks the k closest and votes."
    >
      {(s) => {
        const st = STATES[s];
        const vote = votes(st.k);
        const predicted = st.vote ? color(vote.win as "A" | "B") : "none";
        return (
          <svg viewBox="0 0 570 324" className="mx-auto h-auto w-full max-w-[40rem]">
            <rect x={px(0)} y={py(10)} width={10 * U} height={10 * U} rx={8} fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.2} />
            {/* the growing circle: a unit circle scaled to the radius */}
            <circle
              cx={0}
              cy={0}
              r={U}
              fill={AMBER}
              fillOpacity={0.08}
              stroke={AMBER}
              strokeWidth={2}
              strokeDasharray="5 4"
              vectorEffect="non-scaling-stroke"
              opacity={st.radius > 0 ? 1 : 0}
              style={{ transformOrigin: "center", transform: `translate(${px(Q.x)}px, ${py(Q.y)}px) scale(${Math.max(st.radius, 0.01).toFixed(4)})` }}
            />
            {ranked.slice(0, 5).map((p, i) => (
              <line key={`l${i}`} x1={px(Q.x)} y1={py(Q.y)} x2={px(p.x)} y2={py(p.y)} stroke={color(p.c)} strokeWidth={2} opacity={i < st.shown ? 0.8 : 0} />
            ))}
            {ranked.map((p, i) => (
              <circle
                key={`p${i}`}
                cx={px(p.x)}
                cy={py(p.y)}
                r={8}
                fill={color(p.c)}
                fillOpacity={i < st.shown ? 1 : 0.45}
                stroke="currentColor"
                strokeWidth={i < st.shown ? 2 : 0.8}
                strokeOpacity={i < st.shown ? 0.9 : 0.3}
              />
            ))}
            <circle cx={px(Q.x)} cy={py(Q.y)} r={10} fill={predicted === "none" ? "currentColor" : predicted} fillOpacity={predicted === "none" ? 0.12 : 1} stroke="currentColor" strokeWidth={2.2} />
            <text x={px(Q.x)} y={py(Q.y) + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill="currentColor" opacity={st.vote ? 0 : 0.9}>
              ?
            </text>

            {/* the neighbour list */}
            <g fill="currentColor" fontSize={15}>
              <text x={322} y={40} fontWeight={700}>
                {`k = ${st.k}: nearest neighbours`}
              </text>
              {ranked.slice(0, 5).map((p, i) => (
                <g key={`r${i}`} opacity={i < st.shown ? 1 : 0.15}>
                  <text x={322} y={74 + i * 28} opacity={0.7}>{`${i + 1}.`}</text>
                  <circle cx={352} cy={69 + i * 28} r={7} fill={color(p.c)} />
                  <text x={366} y={74 + i * 28}>{`class ${p.c}`}</text>
                  <text x={448} y={74 + i * 28} opacity={0.8}>{`d = ${f2(p.d)}`}</text>
                </g>
              ))}
              <g opacity={st.vote ? 1 : 0}>
                <rect x={318} y={222} width={240} height={78} rx={10} fill={predicted === "none" ? "none" : predicted} fillOpacity={0.15} stroke={predicted === "none" ? "currentColor" : predicted} />
                <text x={332} y={250}>{`Vote: A ${vote.a}, B ${vote.b}`}</text>
                <text x={332} y={282} fontWeight={700} fontSize={17}>{`Prediction: class ${vote.win}`}</text>
              </g>
            </g>
            <g fontSize={13} fill="currentColor" opacity={0.7}>
              <circle cx={px(0.5)} cy={py(9.4)} r={6} fill={A} />
              <text x={px(0.5) + 11} y={py(9.4) + 4}>class A</text>
              <circle cx={px(3)} cy={py(9.4)} r={6} fill={B} />
              <text x={px(3) + 11} y={py(9.4) + 4}>class B</text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
