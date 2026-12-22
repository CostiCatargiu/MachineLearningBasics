"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Nine raw boxes from a one-to-many head go through NMS; a one-to-one head gives the three boxes directly.
type B = { b: [number, number, number, number]; score: number; obj: number };

const RAW: B[] = [
  { b: [40, 40, 90, 170], score: 0.91, obj: 0 },
  { b: [34, 48, 86, 176], score: 0.74, obj: 0 },
  { b: [46, 34, 98, 160], score: 0.62, obj: 0 },
  { b: [120, 100, 230, 165], score: 0.88, obj: 1 },
  { b: [128, 95, 236, 160], score: 0.79, obj: 1 },
  { b: [112, 106, 222, 170], score: 0.55, obj: 1 },
  { b: [240, 50, 285, 95], score: 0.84, obj: 2 },
  { b: [236, 56, 280, 100], score: 0.66, obj: 2 },
  { b: [246, 46, 292, 90], score: 0.58, obj: 2 },
];

const iou = (a: B["b"], c: B["b"]) => {
  const w = Math.max(0, Math.min(a[2], c[2]) - Math.max(a[0], c[0]));
  const h = Math.max(0, Math.min(a[3], c[3]) - Math.max(a[1], c[1]));
  const i = w * h;
  return i / ((a[2] - a[0]) * (a[3] - a[1]) + (c[2] - c[0]) * (c[3] - c[1]) - i);
};

const THR = 0.5;
// Greedy NMS, recording in which round each box is kept or removed.
const ORDER = RAW.map((_, i) => i).sort((a, c) => RAW[c].score - RAW[a].score);
const ROUND = new Array<number>(RAW.length).fill(-1);
const KEPT: number[] = [];
{
  let round = 0;
  for (const i of ORDER) {
    if (ROUND[i] !== -1) continue;
    ROUND[i] = round;
    KEPT.push(i);
    for (const j of ORDER) if (ROUND[j] === -1 && iou(RAW[i].b, RAW[j].b) > THR) ROUND[j] = round;
    round++;
  }
}
const N = RAW.length;
const PAIRS = (N * (N - 1)) / 2;
const MIN_DUP_IOU = Math.min(...RAW.map((r, j) => (KEPT.includes(j) ? 1 : iou(RAW[KEPT[ROUND[j]]].b, r.b))));

const steps: AnimStep[] = [
  { label: "The same image goes to two kinds of heads. It holds three objects.", ms: 1800 },
  { label: `A one-to-many head learned several positives per object, so it outputs ${N} confident boxes: three on each object.`, ms: 2200 },
  { label: `NMS sorts them by score. The best is ${RAW[KEPT[0]].score}: keep it and remove the boxes that overlap it with IoU above ${THR}.`, ms: 2600 },
  { label: `Next best remaining: ${RAW[KEPT[1]].score}, then ${RAW[KEPT[2]].score}. Each removes its own duplicates, whose IoU with the kept box is at least ${MIN_DUP_IOU.toFixed(2)}.`, ms: 2600 },
  { label: `${N} boxes became ${KEPT.length}. In the worst case NMS compares every pair: ${N} × ${N - 1} / 2 = ${PAIRS} IoUs, more in a crowded scene.`, ms: 2800 },
  { label: "A one-to-one head learned exactly one positive per object. Its other points have low scores.", ms: 2200 },
  { label: `A score threshold alone leaves ${KEPT.length} boxes. No NMS: this is how YOLOv10 and YOLO26 run.`, ms: 2400 },
  { label: "Training uses both heads: the one-to-many head gives rich training signal, the one-to-one head learns to pick one. Inference keeps only the one-to-one head.", ms: 3200 },
];

const OBJ_COLORS = ["#f472b6", "#22d3ee", "#fbbf24"];
const GREEN = "#34d399";
const W = 300;
const H = 190;

function Scene({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={W} height={H} rx={6} fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.35} />
      <rect x={x + 1} y={y + 128} width={W - 2} height={H - 129} fill="currentColor" fillOpacity={0.05} />
      {/* person */}
      <circle cx={x + 64} cy={y + 56} r={11} fill="currentColor" fillOpacity={0.28} />
      <rect x={x + 52} y={y + 70} width={24} height={62} rx={8} fill="currentColor" fillOpacity={0.28} />
      <rect x={x + 54} y={y + 128} width={8} height={38} rx={3} fill="currentColor" fillOpacity={0.28} />
      <rect x={x + 66} y={y + 128} width={8} height={38} rx={3} fill="currentColor" fillOpacity={0.28} />
      {/* car */}
      <rect x={x + 124} y={y + 122} width={102} height={30} rx={8} fill="currentColor" fillOpacity={0.28} />
      <path d={`M${x + 144} ${y + 122} L${x + 156} ${y + 104} L${x + 198} ${y + 104} L${x + 212} ${y + 122} Z`} fill="currentColor" fillOpacity={0.22} />
      <circle cx={x + 148} cy={y + 154} r={9} fill="currentColor" fillOpacity={0.35} />
      <circle cx={x + 204} cy={y + 154} r={9} fill="currentColor" fillOpacity={0.35} />
      {/* sign */}
      <circle cx={x + 262} cy={y + 72} r={19} fill="currentColor" fillOpacity={0.28} />
      <rect x={x + 260} y={y + 92} width={4} height={40} fill="currentColor" fillOpacity={0.25} />
    </g>
  );
}

function Panel({ s, x, y, oneToOne }: { s: number; x: number; y: number; oneToOne: boolean }) {
  const active = oneToOne ? s >= 5 : s >= 1 && s <= 4;
  return (
    <g opacity={s === 0 || active || (!oneToOne && s > 4) ? 1 : 0.45}>
      <text x={x} y={y - 10} fontSize={14} fontWeight={700} fill="currentColor">
        {oneToOne ? "One-to-one head, no NMS" : "One-to-many head + NMS"}
      </text>
      <Scene x={x} y={y} />
      {RAW.map((r, i) => {
        const kept = KEPT.includes(i);
        const removed = !oneToOne && !kept && (s >= 3 || (s === 2 && ROUND[i] === 0));
        const op = oneToOne ? (kept && s >= 5 ? 1 : 0) : s >= 1 ? (removed ? 0.2 : 1) : 0;
        const solid = oneToOne ? s >= 6 : kept && (s >= 3 || (s === 2 && ROUND[i] === 0));
        const [x1, y1, x2, y2] = r.b;
        return (
          <g key={i} opacity={op}>
            <rect
              x={x + x1}
              y={y + y1}
              width={x2 - x1}
              height={y2 - y1}
              fill="none"
              stroke={solid ? GREEN : OBJ_COLORS[r.obj]}
              strokeWidth={solid ? 3 : 2}
              strokeDasharray={removed ? "5 4" : undefined}
            />
            {kept && (
              <text
                x={x + (r.obj === 2 ? x2 : x1 + 2)}
                y={y + y1 - 4}
                textAnchor={r.obj === 2 ? "end" : "start"}
                fontSize={12}
                fontWeight={700}
                fill="currentColor"
              >
                {r.score}
              </text>
            )}
          </g>
        );
      })}
      <text x={x + W / 2} y={y + H + 20} textAnchor="middle" fontSize={13} fill="currentColor" opacity={oneToOne ? (s >= 6 ? 1 : 0) : s >= 4 ? 1 : 0}>
        {oneToOne ? `${KEPT.length} boxes directly` : `${N} boxes → NMS → ${KEPT.length} boxes`}
      </text>
      {oneToOne && (
        <text x={x + W / 2} y={y + H + 38} textAnchor="middle" fontSize={12} fill="currentColor" opacity={s >= 7 ? 0.85 : 0}>
          trained together with a one-to-many head
        </text>
      )}
    </g>
  );
}

export function NmsVsOneToOneAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Two ways to get one box per object"
      steps={steps}
      ariaLabel={`Left: a one-to-many head outputs ${N} boxes on three objects and non-maximum suppression keeps ${KEPT.length}. Right: a one-to-one head outputs the ${KEPT.length} boxes directly, without NMS.`}
    >
      {(s) => (
        <>
          <svg viewBox="0 0 660 262" className="mx-auto hidden h-auto w-full max-w-4xl sm:block">
            <Panel s={s} x={14} y={28} oneToOne={false} />
            <Panel s={s} x={346} y={28} oneToOne />
          </svg>
          <svg viewBox="0 0 328 536" className="mx-auto block h-auto w-full max-w-sm sm:hidden">
            <Panel s={s} x={14} y={26} oneToOne={false} />
            <Panel s={s} x={14} y={290} oneToOne />
          </svg>
        </>
      )}
    </AnimatedDiagram>
  );
}
