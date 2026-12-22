"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Left: a 64 × 64 pixel window with a 16 × 16 object at (16, 16). Right: a 256 × 256 window with a 200 × 200 object at (24, 24).
// A point counts when its cell centre (i + 0.5) · stride lies strictly inside the box.
const LEVELS = [
  { name: "P2", stride: 4 },
  { name: "P3", stride: 8 },
  { name: "P4", stride: 16 },
  { name: "P5", stride: 32 },
];
const SMALL = { a: 16, b: 32, win: 64 };
const LARGE = { a: 24, b: 224, win: 256 };
const VIEW = 240; // both windows drawn 240 units wide

function inside(a: number, b: number, stride: number, win: number) {
  const pts: number[] = [];
  for (let i = 0; i < win / stride; i++) {
    const c = (i + 0.5) * stride;
    if (c > a && c < b) pts.push(c);
  }
  return pts;
}

const counts = LEVELS.map((l) => ({
  small: inside(SMALL.a, SMALL.b, l.stride, SMALL.win).length ** 2,
  large: inside(LARGE.a, LARGE.b, l.stride, LARGE.win).length ** 2,
}));

const steps: AnimStep[] = [
  { label: "A 16 × 16 object (left, in a 64-pixel window) and a 200 × 200 object (right, in a 256-pixel window), both on a 640 input.", ms: 2600 },
  ...LEVELS.map((l, i) => ({
    label: (
      <>
        {l.name}, stride {l.stride}, a {640 / l.stride} × {640 / l.stride} grid: the small object holds <b>{counts[i].small}</b> {counts[i].small === 1 ? "point" : "points"}, the large one{" "}
        <b>{counts[i].large.toLocaleString("en-US")}</b>.
        {l.stride === 32 ? " The small object is half a cell wide and no cell centre falls inside it." : ""}
        {l.stride === 4 ? " P2 gives the small object 4 times the points of P3." : ""}
      </>
    ),
    ms: 2800,
  })),
  { label: "Every level gives the large object many points, while the small one goes from 16 points on P2 to none on P5. That is why small objects need the fine levels.", ms: 3200 },
];

function Panel({ x, box, stride, title, n }: { x: number; box: { a: number; b: number; win: number }; stride: number | null; title: string; n: number | null }) {
  const k = VIEW / box.win;
  const cells = stride ? box.win / stride : 0;
  const cs = stride ? stride * k : 0;
  return (
    <g>
      <text x={x} y={24} fontSize={15} fill="currentColor" fontWeight={600}>
        {title}
      </text>
      <rect x={x} y={36} width={VIEW} height={VIEW} rx={3} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.35} />
      <rect x={x + Math.round(box.a * k)} y={36 + Math.round(box.a * k)} width={Math.round((box.b - box.a) * k)} height={Math.round((box.b - box.a) * k)} fill="#22d3ee" fillOpacity={0.22} stroke="#22d3ee" strokeWidth={2} />
      {stride &&
        Array.from({ length: cells - 1 }, (_, i) => {
          const p = Math.round((i + 1) * cs);
          return (
            <g key={i} stroke="currentColor" strokeOpacity={0.25}>
              <line x1={x + p} y1={36} x2={x + p} y2={36 + VIEW} />
              <line x1={x} y1={36 + p} x2={x + VIEW} y2={36 + p} />
            </g>
          );
        })}
      {stride &&
        Array.from({ length: cells * cells }, (_, i) => {
          const cx = ((i % cells) + 0.5) * stride;
          const cy = (Math.floor(i / cells) + 0.5) * stride;
          const hit = cx > box.a && cx < box.b && cy > box.a && cy < box.b;
          const r = cells > 40 ? (hit ? 1.6 : 0.8) : hit ? 4 : 2;
          return <circle key={i} cx={x + Math.round(cx * k)} cy={36 + Math.round(cy * k)} r={r} fill={hit ? "#34d399" : "currentColor"} fillOpacity={hit ? 1 : 0.35} />;
        })}
      <text x={x} y={36 + VIEW + 26} fontSize={15} fill="currentColor">
        {n === null ? `${box.b - box.a} × ${box.b - box.a} px box` : `${n.toLocaleString("en-US")} ${n === 1 ? "point" : "points"} inside`}
      </text>
    </g>
  );
}

export function StrideLossAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Points inside a small and a large box, level by level"
      steps={steps}
      size="md"
      ariaLabel="A 16 pixel and a 200 pixel box drawn over the prediction grids of P2, P3, P4 and P5. The small box holds 16, 4, 1 and 0 points; the large box 2,500, 625, 144 and 36."
    >
      {(s) => {
        const li = s >= 1 && s <= LEVELS.length ? s - 1 : null;
        const lvl = li === null ? null : LEVELS[li];
        return (
          <svg viewBox="0 0 560 360" className="mx-auto h-auto w-full max-w-2xl" fill="none">
            <Panel x={20} box={SMALL} stride={lvl ? lvl.stride : null} title={lvl ? `16 px object on ${lvl.name}` : "16 px object"} n={li === null ? null : counts[li].small} />
            <Panel x={300} box={LARGE} stride={lvl ? lvl.stride : null} title={lvl ? `200 px object on ${lvl.name}` : "200 px object"} n={li === null ? null : counts[li].large} />
            {s === LEVELS.length + 1 && (
              <g>
                <rect x={20} y={36} width={520} height={VIEW} rx={6} fill="currentColor" fillOpacity={0.9} className="text-background" />
                {LEVELS.map((l, i) => (
                  <g key={l.name}>
                    <text x={50} y={86 + i * 44} fontSize={16} fill="currentColor" fontWeight={600}>
                      {l.name}, stride {l.stride}
                    </text>
                    <text x={260} y={86 + i * 44} fontSize={16} fill="currentColor" className={counts[i].small === 0 ? "text-[#f87171]" : "text-[#34d399]"} fontWeight={600}>
                      {counts[i].small} small
                    </text>
                    <text x={400} y={86 + i * 44} fontSize={16} fill="currentColor">
                      {counts[i].large.toLocaleString("en-US")} large
                    </text>
                  </g>
                ))}
              </g>
            )}
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
