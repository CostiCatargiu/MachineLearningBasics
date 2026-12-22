"use client";

import type { SVGProps } from "react";
import { seeded } from "../demos/ui";
import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The same street scene through a two-stage and a one-stage detector, with a time bar for each.
// Times: Faster R-CNN with VGG-16, as measured in its paper (features 141 ms, proposals 10 ms,
// region-wise head 47 ms, 198 ms in total, 5 FPS); YOLO at 45 FPS, 1000 / 45 = 22.2 ms.

type Box = [number, number, number, number];

const W = 320;
const H = 176;
const OBJ: { box: Box; color: string; name: string }[] = [
  { box: [34, 40, 78, 160], color: "#f472b6", name: "person" },
  { box: [110, 92, 230, 160], color: "#22d3ee", name: "car" },
  { box: [242, 62, 304, 158], color: "#fbbf24", name: "bicycle" },
];
const GREEN = "#34d399";

const FEAT = 141;
const PROP = 10;
const REG = 47;
const TWO_TOTAL = FEAT + PROP + REG;
const ONE_TOTAL = 1000 / 45;
const BUDGET = 1000 / 30;
const MS = 1.45; // SVG units per millisecond on both bars

const jitter = (b: Box, r: () => number, a: number): Box => [b[0] + (r() - 0.5) * a, b[1] + (r() - 0.5) * a, b[2] + (r() - 0.5) * a, b[3] + (r() - 0.5) * a];

// 24 drawn proposals stand for the about 300 a region proposal network keeps.
const PROPOSALS: { b: Box; obj: number }[] = (() => {
  const r = seeded(19);
  const out: { b: Box; obj: number }[] = [];
  OBJ.forEach((o, i) => {
    for (let k = 0; k < 3; k++) out.push({ b: jitter(o.box, r, 26), obj: i });
  });
  for (let k = 0; k < 15; k++) {
    const w = 24 + r() * 70;
    const h = 20 + r() * 60;
    const x = 4 + r() * (W - w - 8);
    const y = 4 + r() * (H - h - 8);
    out.push({ b: [x, y, x + w, y + h], obj: -1 });
  }
  // Interleave so that the first third classified holds a mix of objects and background.
  return out.map((p, i) => ({ p, k: (i * 7) % out.length })).sort((a, b) => a.k - b.k).map((e) => e.p);
})();

const RAW_ONE: { b: Box; obj: number }[] = (() => {
  const r = seeded(5);
  return OBJ.flatMap((o, i) => [0, 1, 2].map(() => ({ b: jitter(o.box, r, 16), obj: i })));
})();

const COLS = 10;
const ROWS = 6;
const CW = W / COLS;
const CH = H / ROWS;
const RESP = OBJ.map((o) => [Math.floor((o.box[0] + o.box[2]) / 2 / CW), Math.floor((o.box[1] + o.box[3]) / 2 / CH)]);

const steps: AnimStep[] = [
  { label: "The same street photo goes into both detectors. It holds a person, a car and a bicycle.", ms: 2000 },
  { label: `Two-stage, stage 1: the backbone computes features (${FEAT} ms) and the region proposal network keeps about 300 proposals (${PROP} ms). 24 are drawn here.`, ms: 3000 },
  { label: "Stage 2: each proposal is cropped from the feature map with RoIAlign and classified, one region after another. 100 of 300 done.", ms: 2600 },
  { label: `All 300 regions classified in ${REG} ms: most are background and drop out, the rest get a class and a refined box.`, ms: 2600 },
  { label: `NMS removes the duplicates: 3 boxes after ${TWO_TOTAL} ms, about 5 frames per second with VGG-16.`, ms: 2600 },
  { label: `One-stage: a grid covers the whole image and every cell predicts boxes and classes in the same single pass, ${ONE_TOTAL.toFixed(1)} ms for YOLO.`, ms: 2800 },
  { label: "Several cells near each object predict a confident box, so each object has duplicates.", ms: 2200 },
  { label: "NMS keeps the best box per object: the same 3 answers, with no per-region step.", ms: 2400 },
  {
    label: `At 30 frames per second a frame arrives every ${BUDGET.toFixed(1)} ms. ${TWO_TOTAL} ms is ${(TWO_TOTAL / BUDGET).toFixed(1)} times that budget; ${ONE_TOTAL.toFixed(1)} ms fits.`,
    ms: 3400,
  },
];

function Scene({ x, y }: { x: number; y: number }) {
  const f = { fill: "currentColor", fillOpacity: 0.26 } as const;
  return (
    <g>
      <rect x={x} y={y} width={W} height={H} rx={6} fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.35} />
      <rect x={x + 1} y={y + 146} width={W - 2} height={H - 147} fill="currentColor" fillOpacity={0.06} />
      <path d={`M${x + 10} ${y + 162} H${x + W - 10}`} stroke="currentColor" strokeOpacity={0.25} strokeDasharray="14 10" strokeWidth={2} />
      {/* person */}
      <circle cx={x + 56} cy={y + 52} r={10} {...f} />
      <rect x={x + 45} y={y + 64} width={22} height={54} rx={8} {...f} />
      <rect x={x + 47} y={y + 114} width={8} height={44} rx={3} {...f} />
      <rect x={x + 58} y={y + 114} width={8} height={44} rx={3} {...f} />
      {/* car */}
      <rect x={x + 112} y={y + 120} width={116} height={30} rx={8} {...f} />
      <path d={`M${x + 132} ${y + 120} L${x + 148} ${y + 96} L${x + 196} ${y + 96} L${x + 214} ${y + 120} Z`} fill="currentColor" fillOpacity={0.2} />
      <circle cx={x + 138} cy={y + 151} r={9} fill="currentColor" fillOpacity={0.36} />
      <circle cx={x + 204} cy={y + 151} r={9} fill="currentColor" fillOpacity={0.36} />
      {/* bicycle and rider */}
      <circle cx={x + 256} cy={y + 142} r={13} fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={3} />
      <circle cx={x + 290} cy={y + 142} r={13} fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={3} />
      <path d={`M${x + 256} ${y + 142} L${x + 270} ${y + 118} L${x + 290} ${y + 142} M${x + 270} ${y + 118} L${x + 284} ${y + 116}`} stroke="currentColor" strokeOpacity={0.4} strokeWidth={3} fill="none" />
      <circle cx={x + 274} cy={y + 72} r={8} {...f} />
      <path d={`M${x + 274} ${y + 82} L${x + 270} ${y + 116} M${x + 274} ${y + 90} L${x + 286} ${y + 112}`} stroke="currentColor" strokeOpacity={0.3} strokeWidth={7} strokeLinecap="round" fill="none" />
    </g>
  );
}

function Rect({ x, y, b, ...rest }: { x: number; y: number; b: Box } & SVGProps<SVGRectElement>) {
  return <rect x={x + b[0]} y={y + b[1]} width={b[2] - b[0]} height={b[3] - b[1]} fill="none" {...rest} />;
}

function Bar({ x, y, s, two }: { x: number; y: number; s: number; two: boolean }) {
  const segs = two
    ? [
        { ms: FEAT, color: "#7c5cff", on: s >= 1 ? 1 : 0 },
        { ms: PROP, color: "#f472b6", on: s >= 1 ? 1 : 0 },
        { ms: REG, color: "#fbbf24", on: s >= 3 ? 1 : s === 2 ? 1 / 3 : 0 },
      ]
    : [{ ms: ONE_TOTAL, color: "#22d3ee", on: s >= 5 ? 1 : 0 }];
  let off = 0;
  const parts = segs.map((g) => {
    const px = off;
    off += g.ms * MS;
    return { ...g, px };
  });
  const showBudget = s === 8 ? 1 : 0.45;
  const text = two
    ? s === 0
      ? "time per image"
      : s === 1
        ? `features ${FEAT} + proposals ${PROP} ms`
        : s === 2
          ? `${FEAT} + ${PROP} + regions ... ms`
          : `${FEAT} + ${PROP} + ${REG} = ${TWO_TOTAL} ms (5 FPS)`
    : s < 5
      ? "time per image"
      : `one pass: ${ONE_TOTAL.toFixed(1)} ms (45 FPS)${s >= 7 ? ", then NMS" : ""}`;
  return (
    <g>
      <rect x={x} y={y} width={TWO_TOTAL * MS} height={14} rx={3} fill="currentColor" fillOpacity={0.07} />
      {parts.map((g, i) => (
        <rect key={i} x={x + g.px} y={y} width={g.ms * MS} height={14} fill={g.color} fillOpacity={0.75} style={{ transform: `scaleX(${g.on})` }} />
      ))}
      <line x1={x + BUDGET * MS} x2={x + BUDGET * MS} y1={y - 6} y2={y + 20} stroke={GREEN} strokeWidth={2} strokeDasharray="4 3" opacity={showBudget} />
      <text x={x + BUDGET * MS + 4} y={y - 4} fontSize={11} fill="currentColor" opacity={showBudget}>
        33 ms = 30 FPS
      </text>
      <text x={x} y={y + 32} fontSize={12} fill="currentColor" opacity={0.85}>
        {text}
      </text>
    </g>
  );
}

function Panel({ s, x, y, two }: { s: number; x: number; y: number; two: boolean }) {
  const active = s === 0 || s === 8 || (two ? s >= 1 && s <= 4 : s >= 5 && s <= 7);
  return (
    <g opacity={active ? 1 : 0.4}>
      <text x={x} y={y - 10} fontSize={14} fontWeight={700} fill="currentColor">
        {two ? "Two-stage (Faster R-CNN)" : "One-stage (YOLO)"}
      </text>
      <Scene x={x} y={y} />
      {two &&
        PROPOSALS.map((p, i) => {
          const done = s >= 3 || (s === 2 && i < PROPOSALS.length / 3);
          const visible = s >= 1 && s <= 3 && !(done && p.obj < 0 && s >= 3);
          const color = done && p.obj >= 0 ? OBJ[p.obj].color : "currentColor";
          return (
            <Rect
              key={i}
              x={x}
              y={y}
              b={p.b}
              stroke={color}
              strokeOpacity={done ? 0.9 : 0.45}
              strokeWidth={done ? 2 : 1.2}
              strokeDasharray={done ? undefined : "4 3"}
              opacity={visible ? (done && p.obj < 0 ? 0.35 : 1) : 0}
            />
          );
        })}
      {two && (
        <text x={x + W - 6} y={y + 16} textAnchor="end" fontSize={12} fontWeight={700} fill="currentColor" opacity={s >= 1 && s <= 3 ? 0.9 : 0}>
          {s === 1 ? "300 proposals" : s === 2 ? "classified 100 / 300" : "classified 300 / 300"}
        </text>
      )}
      {!two &&
        Array.from({ length: COLS * ROWS }, (_, i) => {
          const c = i % COLS;
          const r = Math.floor(i / COLS);
          const resp = RESP.findIndex(([rc, rr]) => rc === c && rr === r);
          return (
            <rect
              key={i}
              x={x + c * CW}
              y={y + r * CH}
              width={CW}
              height={CH}
              fill={resp >= 0 ? OBJ[resp].color : "#22d3ee"}
              fillOpacity={resp >= 0 ? 0.35 : 0.1}
              stroke="currentColor"
              strokeOpacity={0.3}
              opacity={s >= 5 && s <= 6 ? 1 : 0}
            />
          );
        })}
      {!two &&
        RAW_ONE.map((p, i) => (
          <Rect key={i} x={x} y={y} b={p.b} stroke={OBJ[p.obj].color} strokeWidth={2} opacity={s === 6 ? 1 : 0} />
        ))}
      {OBJ.map((o, i) => {
        const on = two ? s === 4 || s === 8 : s === 7 || s === 8;
        return (
          <g key={i} opacity={on ? 1 : 0}>
            <Rect x={x} y={y} b={o.box} stroke={GREEN} strokeWidth={3} />
            <text x={x + o.box[0] + 2} y={y + o.box[1] - 4} fontSize={12} fontWeight={700} fill="currentColor">
              {o.name}
            </text>
          </g>
        );
      })}
      <Bar x={x} y={y + H + 24} s={s} two={two} />
    </g>
  );
}

export function TwoVsOneStageAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Two-stage and one-stage on the same image"
      steps={steps}
      ariaLabel={`Left: a two-stage detector proposes about 300 regions, classifies them one by one and keeps 3 boxes after ${TWO_TOTAL} ms. Right: a one-stage detector predicts on a grid in one pass of ${ONE_TOTAL.toFixed(1)} ms and keeps the same 3 boxes after NMS. A dashed line marks the 33 ms budget of a 30 FPS camera.`}
      caption="Times from the papers: Faster R-CNN with VGG-16 and YOLO, on different GPUs of 2015 and 2016. Both bars use the same time scale."
    >
      {(s) => (
        <>
          <svg viewBox="0 0 700 272" className="mx-auto hidden h-auto w-full max-w-5xl sm:block">
            <Panel s={s} x={14} y={28} two />
            <Panel s={s} x={366} y={28} two={false} />
          </svg>
          <svg viewBox="0 0 348 540" className="mx-auto block h-auto w-full max-w-sm sm:hidden">
            <Panel s={s} x={14} y={26} two />
            <Panel s={s} x={14} y={296} two={false} />
          </svg>
        </>
      )}
    </AnimatedDiagram>
  );
}
