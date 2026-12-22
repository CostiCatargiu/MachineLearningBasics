"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// 2 face windows and 32 background windows. In this example every stage keeps every face
// and rejects half of the background windows that reach it.
const STAGES = 5;
const FACES = 2;
const BACKGROUND = 32;
const N = FACES + BACKGROUND;
// stage (1..5) where each window is rejected; 0 = never rejected
const rejectAt = Array.from({ length: N }, (_, i) => {
  if (i < FACES) return 0;
  const j = i - FACES;
  let left = BACKGROUND;
  let start = 0;
  for (let k = 1; k <= STAGES; k++) {
    const drop = left / 2;
    if (j < start + drop) return k;
    start += drop;
    left -= drop;
  }
  return 0;
});
const reachCount = (k: number) => rejectAt.filter((r) => r === 0 || r >= k).length; // windows that reach stage k
const rejectCount = (k: number) => rejectAt.filter((r) => r === k).length;
const runs = Array.from({ length: STAGES }, (_, i) => reachCount(i + 1));
const totalRuns = runs.reduce((a, b) => a + b, 0);
const survivors = reachCount(STAGES + 1);

const PINK = "#f472b6";
const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const T = 10;
const G = 13;
const BOX0 = 104;
const STEP = 124;
const QX = (k: number) => (k === 0 ? 34 : BOX0 + (k - 1) * STEP + 66); // queue after stage k
const QY = 52;
const TRAY_Y = 186;

function tokenPos(i: number, s: number) {
  const r = rejectAt[i];
  if (r !== 0 && r <= s) {
    const idx = rejectAt.slice(0, i).filter((x) => x === r).length;
    return { x: BOX0 + (r - 1) * STEP + 4 + (idx % 4) * G, y: TRAY_Y + Math.floor(idx / 4) * G, out: true };
  }
  const k = Math.min(s, STAGES);
  const idx = rejectAt.slice(0, i).filter((x) => x === 0 || x > k).length;
  return { x: QX(k) + (idx % 4) * G, y: QY + Math.floor(idx / 4) * G, out: false };
}

const steps: AnimStep[] = [
  { label: <>A photo gives many windows to check. Here there are {N}: {FACES} faces (pink) and {BACKGROUND} background windows (violet).</>, ms: 2600 },
  ...Array.from({ length: STAGES }, (_, i) => {
    const k = i + 1;
    return {
      label: (
        <>
          Stage {k}
          {k === 1 ? ", with only 2 features," : ""} checks {reachCount(k)} windows and rejects {rejectCount(k)} background windows. {reachCount(k + 1)} pass
          to {k === STAGES ? "the end" : `stage ${k + 1}`}.
        </>
      ),
      ms: k === 1 ? 2600 : 2000,
    };
  }),
  {
    label: (
      <>
        {survivors} windows passed all stages: the {FACES} faces and 1 background window, which more stages would remove. The stages ran {runs.join(" + ")} = {totalRuns} times
        instead of {N} × {STAGES} = {N * STAGES}.
      </>
    ),
    ms: 4200,
  },
];

/** Windows flowing through a Viola-Jones attentional cascade: cheap early stages reject most background windows. */
export function ViolaJonesCascadeAnimDiagram() {
  return (
    <AnimatedDiagram
      title="The attentional cascade"
      steps={steps}
      ariaLabel={`Animation of a detection cascade with ${STAGES} stages. ${N} windows enter: ${FACES} faces and ${BACKGROUND} background windows. Each stage keeps every face and rejects half of the background windows that reach it: ${Array.from({ length: STAGES }, (_, i) => rejectCount(i + 1)).join(", ")}. ${survivors} windows pass all stages. The stages run ${totalRuns} times in total instead of ${N * STAGES}.`}
      caption="In this example every stage keeps all faces and rejects half of the background windows that reach it. In the real detector, the first stage uses 2 features and rejects about half of the background."
    >
      {(s) => (
        <svg viewBox="0 0 740 280" className="mx-auto h-auto w-full min-w-[560px] max-w-4xl">
          <text x={QX(0) + 25} y={30} textAnchor="middle" fontSize={13} fontWeight={600} fill="currentColor">
            Windows
          </text>
          {Array.from({ length: STAGES }, (_, i) => {
            const k = i + 1;
            const x = BOX0 + i * STEP;
            const active = s === k;
            const done = s >= k;
            return (
              <g key={k}>
                <rect x={x} y={44} width={58} height={124} rx={8} fill={CYAN} fillOpacity={active ? 0.3 : 0.08} stroke={CYAN} strokeWidth={active ? 2.5 : 1.2} />
                <text x={x + 29} y={30} textAnchor="middle" fontSize={13} fontWeight={600} fill="currentColor">
                  Stage {k}
                </text>
                <text x={x + 29} y={96} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.8}>
                  {k === 1 ? "2" : "more"}
                </text>
                <text x={x + 29} y={112} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.8}>
                  features
                </text>
                <path d={`M${x + 58} ${106} h8`} stroke="currentColor" strokeOpacity={0.4} />
                <text x={x + 29} y={270} textAnchor="middle" fontSize={12} fill="currentColor" opacity={done ? 0.85 : 0}>
                  {`rejected ${rejectCount(k)}`}
                </text>
                <path d={`M${x + 29} 168 v14`} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="3 3" />
              </g>
            );
          })}
          <text x={QX(STAGES) + 25} y={30} textAnchor="middle" fontSize={13} fontWeight={600} fill="currentColor" opacity={s > STAGES ? 1 : 0.35}>
            Faces?
          </text>
          {rejectAt.map((_, i) => {
            const p = tokenPos(i, s);
            const face = i < FACES;
            return (
              <rect
                key={i}
                x={0}
                y={0}
                width={T}
                height={T}
                rx={2}
                fill={face ? PINK : VIOLET}
                fillOpacity={p.out ? 0.25 : face ? 0.9 : 0.7}
                stroke={face ? PINK : VIOLET}
                strokeOpacity={p.out ? 0.4 : 1}
                style={{ transform: `translate(${p.x}px, ${p.y}px)` }}
              />
            );
          })}
          <text x={QX(Math.min(s, STAGES)) + 25} y={QY + Math.ceil(reachCount(Math.min(s, STAGES) + 1) / 4) * G + 14} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.85}>
            {`${reachCount(Math.min(s, STAGES) + 1)} left`}
          </text>
        </svg>
      )}
    </AnimatedDiagram>
  );
}
