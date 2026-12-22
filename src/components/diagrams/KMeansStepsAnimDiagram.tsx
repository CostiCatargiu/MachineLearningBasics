"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const C1 = "#7c5cff";
const C2 = "#22d3ee";

const PTS = [1, 2, 4, 8, 9, 12];
const START: [number, number] = [2, 4];

type State = { centres: [number, number]; assign: (0 | 1)[] | null; phase: "start" | "assign" | "update" | "done"; wcss: number | null; note: string };

const fmt = (v: number) => String(Number(v.toFixed(2)));
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const wcss = (c: [number, number], a: (0 | 1)[]) => PTS.reduce((s, p, i) => s + (p - c[a[i]]) ** 2, 0);

function run(): State[] {
  const out: State[] = [{ centres: START, assign: null, phase: "start", wcss: null, note: "" }];
  let c = START;
  let prev: (0 | 1)[] | null = null;
  for (let it = 0; it < 4; it++) {
    const a = PTS.map((p) => (Math.abs(p - c[0]) <= Math.abs(p - c[1]) ? 0 : 1)) as (0 | 1)[];
    const same = prev !== null && a.every((v, i) => v === prev![i]);
    out.push({ centres: c, assign: a, phase: same ? "done" : "assign", wcss: wcss(c, a), note: "" });
    if (same) break;
    const groups = [0, 1].map((k) => PTS.filter((_, i) => a[i] === k));
    const next: [number, number] = [mean(groups[0]), mean(groups[1])];
    out.push({ centres: next, assign: a, phase: "update", wcss: wcss(next, a), note: groups.map((g, k) => `c${k + 1} = (${g.join(" + ")}) / ${g.length} = ${fmt(next[k])}`).join("   ") });
    c = next;
    prev = a;
  }
  return out;
}

const STATES = run();

function caption(s: State, i: number): string {
  if (s.phase === "start") return `Six points on a line and k = 2. Start with two centres at ${START[0]} and ${START[1]}, a deliberately poor guess.`;
  const groups = [0, 1].map((k) => PTS.filter((_, j) => s.assign![j] === k).join(", "));
  if (s.phase === "assign") {
    const switched = i > 1 ? PTS.filter((_, j) => s.assign![j] !== STATES[i - 2].assign![j]) : [];
    const sw = switched.length ? ` Point ${switched.join(", ")} switches sides.` : "";
    return `Assign: every point joins its nearest centre, giving {${groups[0]}} and {${groups[1]}}.${sw} Sum of squared distances: ${fmt(s.wcss!)}.`;
  }
  if (s.phase === "update") return `Update: each centre moves to the mean of its points, ${s.note.replace(/ {3}/, " and ")}. The sum drops to ${fmt(s.wcss!)}.`;
  return `Assign again: no point changes its centre, so k-means has converged with a sum of ${fmt(s.wcss!)}.`;
}

const steps: AnimStep[] = STATES.map((s, i) => ({ label: caption(s, i), ms: s.phase === "start" ? 2600 : 3200 }));

const px = (x: number) => 30 + x * 41;
const AXIS = 132;

/** k-means with k = 2 on six numbers: assign, update, assign, update, converged. */
export function KMeansStepsAnimDiagram() {
  return (
    <AnimatedDiagram
      title="k-means, one step at a time"
      size="md"
      steps={steps}
      ariaLabel="Animation: k-means with k = 2 on the points 1, 2, 4, 8, 9 and 12. The centres start at 2 and 4. First assignment: {1, 2} and {4, 8, 9, 12}, sum of squares 106. Update: centres 1.5 and 8.25, sum 33.25. Second assignment: point 4 switches, giving {1, 2, 4} and {8, 9, 12}, sum 21.44. Update: centres 2.33 and 9.67, sum 13.33. Third assignment: nothing changes, so it has converged."
      caption="Each assign step and each update step can only lower the sum of squared distances, so k-means always stops."
    >
      {(s) => {
        const st = STATES[s];
        return (
          <svg viewBox="0 0 600 200" className="mx-auto h-auto w-full max-w-[40rem]">
            <g fill="currentColor" fontSize={15} textAnchor="middle">
              <text x={300} y={24} fontWeight={700}>
                {st.phase === "start" ? "Start" : st.phase === "update" ? "Update the centres" : st.phase === "assign" ? "Assign the points" : "Converged"}
              </text>
              <text x={300} y={48} opacity={st.wcss === null ? 0 : 0.85}>
                {st.wcss === null ? "" : `sum of squared distances = ${fmt(st.wcss)}`}
              </text>
            </g>
            <line x1={px(0) - 6} x2={px(13) + 6} y1={AXIS} y2={AXIS} stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.5} />
            {Array.from({ length: 14 }, (_, x) => (
              <g key={x}>
                <line x1={px(x)} x2={px(x)} y1={AXIS - 4} y2={AXIS + 4} stroke="currentColor" strokeOpacity={0.4} />
                <text x={px(x)} y={AXIS + 40} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.55}>
                  {x}
                </text>
              </g>
            ))}
            {/* distance from each point to its centre, drawn as a bracket under the axis */}
            {PTS.map((p, i) => {
              const a = st.assign?.[i];
              const c = a === undefined ? p : st.centres[a];
              const lo = Math.min(p, c);
              const w = Math.abs(p - c) * 41;
              return (
                <rect
                  key={`d${i}`}
                  x={0}
                  y={0}
                  width={41}
                  height={4}
                  rx={2}
                  fill={a === 1 ? C2 : C1}
                  opacity={a === undefined || w === 0 ? 0 : 0.55}
                  style={{ transform: `translate(${px(lo)}px, ${AXIS + 10 + (i % 2) * 7}px) scaleX(${Math.max(w / 41, 0.001)})` }}
                />
              );
            })}
            {PTS.map((p, i) => {
              const a = st.assign?.[i];
              return (
                <circle key={`p${i}`} cx={px(p)} cy={AXIS} r={9} fill={a === undefined ? "currentColor" : a === 0 ? C1 : C2} fillOpacity={a === undefined ? 0.3 : 1} stroke="currentColor" strokeWidth={1.2} />
              );
            })}
            {st.centres.map((c, k) => (
              <g key={`c${k}`} style={{ transform: `translate(${px(c)}px, 0px)` }}>
                <path d={`M-11 ${AXIS - 40} L11 ${AXIS - 40} L0 ${AXIS - 18} Z`} fill={k === 0 ? C1 : C2} stroke="currentColor" strokeWidth={1.5} />
                <text x={0} y={AXIS - 48} textAnchor="middle" fontSize={14} fontWeight={700} fill="currentColor">
                  {`c${k + 1} = ${fmt(c)}`}
                </text>
              </g>
            ))}
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
