"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { clipSteps, corners, enclosingBox, iouXYXY, polygonArea, rotatedIoU, type Pt, type RBox } from "@/lib/rotated";

// A 2 × 2 square A and the same square B turned 45 degrees, both centered at the origin.
const A: RBox = { cx: 0, cy: 0, w: 2, h: 2, angle: 0 };
const B: RBox = { cx: 0, cy: 0, w: 2, h: 2, angle: Math.PI / 4 };
const CA = corners(A);
const CB = corners(B);
const STEPS = clipSteps(CA, CB);
const AREAS = STEPS.map(polygonArea);
const INTER = AREAS[AREAS.length - 1];
const UNION = A.w * A.h + B.w * B.h - INTER;
const IOU = rotatedIoU(A, B);
const UPRIGHT = iouXYXY(enclosingBox(A), enclosingBox(B));

const OX = 175;
const OY = 165;
const K = 78;
const sx = (p: Pt) => Math.round((OX + p[0] * K) * 10) / 10;
const sy = (p: Pt) => Math.round((OY + p[1] * K) * 10) / 10;
const pts = (p: Pt[]) => p.map((q) => `${sx(q)},${sy(q)}`).join(" ");

const CYAN = "#22d3ee";
const PINK = "#f472b6";
const GREEN = "#34d399";
const RED = "#f87171";

const f4 = (v: number) => v.toFixed(4);

const steps: AnimStep[] = [
  { label: <>Box A is a 2 × 2 square, area 4. Box B is the same square turned 45 degrees, also area 4.</>, ms: 2400 },
  { label: <>Start the overlap with the 4 corners of A. Now cut it with each edge of B in turn.</>, ms: 2200 },
  ...STEPS.map((p, i) => ({
    label: (
      <>
        Edge {i + 1} of B cuts off the corner that lies on its outer side: {p.length} corners left, area {f4(AREAS[i])}.
      </>
    ),
    ms: 2200,
  })),
  { label: <>After all 4 edges, the overlap is a regular octagon with area {f4(INTER)}.</>, ms: 2400 },
  {
    label: (
      <>
        Union = 4 + 4 − {f4(INTER)} = {f4(UNION)}, so the rotated IoU = {f4(INTER)} / {f4(UNION)} = {f4(IOU)}. Their upright boxes would give {f4(UPRIGHT)}.
      </>
    ),
    ms: 3400,
  },
];

const LAST_CLIP = 1 + STEPS.length; // index of the step that applies the last edge

function polyAt(s: number): Pt[] {
  if (s <= 1) return CA;
  return STEPS[Math.min(s - 2, STEPS.length - 1)];
}

export function RotatedIouAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Rotated IoU by clipping, one edge at a time"
      steps={steps}
      size="md"
      ariaLabel={`A square and the same square turned 45 degrees. The overlap starts as the first square and is cut by each of the 4 edges of the second, leaving an octagon of area ${f4(INTER)}. The union is ${f4(UNION)} and the IoU ${f4(IOU)}.`}
    >
      {(s) => {
        const clipping = s >= 2 && s <= LAST_CLIP;
        const edge = s - 2;
        const prev = clipping ? polyAt(s - 1) : null;
        const cur = polyAt(s);
        let edgeLine: [Pt, Pt] | null = null;
        if (clipping) {
          const a = CB[edge];
          const b = CB[(edge + 1) % CB.length];
          const d: Pt = [b[0] - a[0], b[1] - a[1]];
          edgeLine = [
            [a[0] - 0.35 * d[0], a[1] - 0.35 * d[1]],
            [b[0] + 0.35 * d[0], b[1] + 0.35 * d[1]],
          ];
        }
        const showPoly = s >= 1;
        const done = s > LAST_CLIP;
        const rows: [string, number][] = [
          [`Area of A = 2 × 2 = 4`, 0],
          [`Area of B = 4`, 0],
          [`Overlap: ${cur.length} corners, area ${f4(polygonArea(cur))}`, 1],
          [`Union = 4 + 4 − ${f4(INTER)} = ${f4(UNION)}`, LAST_CLIP + 2],
          [`IoU = ${f4(INTER)} / ${f4(UNION)} = ${f4(IOU)}`, LAST_CLIP + 2],
          [`Upright boxes: IoU ${f4(UPRIGHT)}`, LAST_CLIP + 2],
        ];
        return (
          <svg viewBox="0 0 680 330" className="mx-auto h-auto w-full max-w-3xl" fill="none">
            <polygon points={pts(CA)} fill={CYAN} fillOpacity={0.12} stroke={CYAN} strokeWidth={2.5} />
            <polygon points={pts(CB)} fill={PINK} fillOpacity={0.12} stroke={PINK} strokeWidth={2.5} />
            {prev && <polygon points={pts(prev)} fill={RED} fillOpacity={0.35} stroke={RED} strokeWidth={1.5} strokeDasharray="5 4" />}
            <polygon
              points={pts(cur)}
              fill={GREEN}
              fillOpacity={done ? 0.55 : 0.35}
              stroke={GREEN}
              strokeWidth={3}
              opacity={showPoly ? 1 : 0}
            />
            {showPoly &&
              cur.map((p, i) => <circle key={i} cx={sx(p)} cy={sy(p)} r={4} fill={GREEN} stroke="currentColor" strokeOpacity={0.6} />)}
            {edgeLine && (
              <line
                x1={sx(edgeLine[0])}
                y1={sy(edgeLine[0])}
                x2={sx(edgeLine[1])}
                y2={sy(edgeLine[1])}
                stroke="currentColor"
                strokeWidth={3}
                strokeDasharray="10 6"
              />
            )}
            <text x={OX - 78} y={OY + 100} fontSize={16} fontWeight={600} fill="currentColor" className="text-[#22d3ee]">
              A
            </text>
            <text x={OX + 92} y={OY - 92} fontSize={16} fontWeight={600} fill="currentColor" className="text-[#f472b6]">
              B
            </text>
            <text x={OX - 150} y={318} fontSize={13} fill="currentColor" opacity={0.75}>
              {clipping ? `cutting with edge ${edge + 1} of B (dashed)` : done ? "overlap polygon: an octagon" : " "}
            </text>

            {rows.map(([t, from], i) => (
              <text key={i} x={370} y={62 + i * 40} fontSize={i >= 3 && i <= 4 ? 17 : 15} fontWeight={i === 4 ? 700 : 400} fill="currentColor" opacity={s >= from ? (i === 5 ? 0.7 : 1) : 0}>
                {t}
              </text>
            ))}
            <g opacity={s >= 2 && s <= LAST_CLIP ? 1 : 0}>
              <rect x={370} y={282} width={14} height={14} fill={RED} fillOpacity={0.5} />
              <text x={392} y={294} fontSize={13} fill="currentColor">
                the part this edge cuts away
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
