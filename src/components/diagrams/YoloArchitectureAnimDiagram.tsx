"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// A 640 × 640 image through a modern YOLO: backbone (strides 4 to 32), neck (FPN top-down, PAN bottom-up),
// heads on P3, P4 and P5, then NMS or a one-to-one head.
const IMG = 640;
const LEVELS = [
  { name: "P3", stride: 8 },
  { name: "P4", stride: 16 },
  { name: "P5", stride: 32 },
].map((l) => ({ ...l, size: IMG / l.stride, points: (IMG / l.stride) ** 2 }));
const TOTAL = LEVELS.reduce((a, l) => a + l.points, 0);
const fmt = (v: number) => v.toLocaleString("en-US");

const steps: AnimStep[] = [
  { label: `A ${IMG} × ${IMG} image with 3 color channels goes into the network.`, ms: 2000 },
  { label: `The first backbone stage gives a ${IMG / 4} × ${IMG / 4} feature map: stride 4, so each cell covers 4 × 4 pixels.` },
  {
    label: `Each further stage halves the size: ${LEVELS[0].size} × ${LEVELS[0].size} at stride 8, ${LEVELS[1].size} × ${LEVELS[1].size} at stride 16 and ${LEVELS[2].size} × ${LEVELS[2].size} at stride 32.`,
    ms: 2400,
  },
  { label: "A pooling block (SPPF) or an attention block at the end mixes context from the whole image into the coarsest map." },
  { label: "Neck, top-down path as in FPN: the coarse maps, which know what is in the image, are upsampled and fused into the finer ones.", ms: 2600 },
  { label: "Neck, bottom-up path as in PANet: the fine maps, which know where things are, are downsampled and fused back. The result is P3, P4 and P5.", ms: 2600 },
  ...LEVELS.map((l, i) => ({
    label: `The head on ${l.name} predicts at ${l.size} × ${l.size} = ${fmt(l.points)} points with stride ${l.stride}: ${["small objects", "medium objects", "large objects"][i]}.`,
    ms: 2200,
  })),
  {
    label: `${LEVELS.map((l) => fmt(l.points)).join(" + ")} = ${fmt(TOTAL)} predictions, each with class scores and a box. NMS, or a one-to-one head in YOLOv10 and YOLO26, keeps one box per object.`,
    ms: 3200,
  },
];

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const GREEN = "#34d399";
const AMBER = "#fbbf24";
const PINK = "#f472b6";

type Id = "c2" | "c3" | "c4" | "c5" | "sppf" | "f3" | "f4" | "r5" | "p3" | "p4" | "p5" | "h3" | "h4" | "h5" | "all" | "post" | "out";
type Rect = { x: number; y: number; w: number; h: number };

const NODES: Record<Id, { lines: string[]; color: string; stage: number }> = {
  c2: { lines: ["C2  s = 4", `${IMG / 4} × ${IMG / 4}`], color: VIOLET, stage: 1 },
  c3: { lines: ["C3  s = 8", `${LEVELS[0].size} × ${LEVELS[0].size}`], color: VIOLET, stage: 2 },
  c4: { lines: ["C4  s = 16", `${LEVELS[1].size} × ${LEVELS[1].size}`], color: VIOLET, stage: 2 },
  c5: { lines: ["C5  s = 32", `${LEVELS[2].size} × ${LEVELS[2].size}`], color: VIOLET, stage: 2 },
  sppf: { lines: ["SPPF", "context"], color: VIOLET, stage: 3 },
  f3: { lines: ["fuse"], color: CYAN, stage: 4 },
  f4: { lines: ["fuse"], color: CYAN, stage: 4 },
  r5: { lines: ["reduce"], color: CYAN, stage: 4 },
  p3: { lines: ["P3", `${LEVELS[0].size} × ${LEVELS[0].size}`], color: GREEN, stage: 5 },
  p4: { lines: ["P4", `${LEVELS[1].size} × ${LEVELS[1].size}`], color: GREEN, stage: 5 },
  p5: { lines: ["P5", `${LEVELS[2].size} × ${LEVELS[2].size}`], color: GREEN, stage: 5 },
  h3: { lines: ["head", "s = 8"], color: AMBER, stage: 6 },
  h4: { lines: ["head", "s = 16"], color: AMBER, stage: 7 },
  h5: { lines: ["head", "s = 32"], color: AMBER, stage: 8 },
  all: { lines: [fmt(TOTAL), "points"], color: PINK, stage: 9 },
  post: { lines: ["NMS or", "one-to-one"], color: PINK, stage: 9 },
  out: { lines: ["boxes +", "classes"], color: PINK, stage: 9 },
};

// [from, to, stage]; "img" is the picture.
const EDGES: [Id | "img", Id, number][] = [
  ["img", "c2", 1],
  ["c2", "c3", 2],
  ["c3", "c4", 2],
  ["c4", "c5", 2],
  ["c5", "sppf", 3],
  ["c3", "f3", 4],
  ["c4", "f4", 4],
  ["sppf", "r5", 4],
  ["r5", "f4", 4],
  ["f4", "f3", 4],
  ["f3", "p3", 5],
  ["p3", "p4", 5],
  ["f4", "p4", 5],
  ["p4", "p5", 5],
  ["r5", "p5", 5],
  ["p3", "h3", 6],
  ["p4", "h4", 7],
  ["p5", "h5", 8],
  ["h3", "all", 9],
  ["h4", "all", 9],
  ["h5", "all", 9],
  ["all", "post", 9],
  ["post", "out", 9],
];

type Layout = {
  w: number;
  h: number;
  img: Rect;
  nodes: Record<Id, Rect>;
  labels: { x: number; y: number; text: string; anchor: "start" | "middle" }[];
};

const row = (y: number, h: number, xs: number[], w: number) => xs.map((x) => ({ x, y, w, h }));

const WIDE: Layout = (() => {
  const [c3, c4, c5] = [70, 130, 190].map((y) => ({ x: 112, y, w: 104, h: 40 }));
  const [f3, f4, r5] = [70, 130, 190].map((y) => ({ x: 246, y, w: 80, h: 40 }));
  const [p3, p4, p5] = [70, 130, 190].map((y) => ({ x: 354, y, w: 88, h: 40 }));
  const [h3, h4, h5] = [70, 130, 190].map((y) => ({ x: 472, y, w: 80, h: 40 }));
  return {
    w: 660,
    h: 304,
    img: { x: 8, y: 106, w: 80, h: 80 },
    nodes: {
      c2: { x: 112, y: 14, w: 104, h: 38 },
      c3,
      c4,
      c5,
      sppf: { x: 112, y: 248, w: 104, h: 36 },
      f3,
      f4,
      r5,
      p3,
      p4,
      p5,
      h3,
      h4,
      h5,
      all: { x: 582, y: 40, w: 72, h: 40 },
      post: { x: 582, y: 130, w: 72, h: 40 },
      out: { x: 582, y: 220, w: 72, h: 40 },
    },
    labels: [
      { x: 164, y: 300, text: "backbone", anchor: "middle" },
      { x: 286, y: 248, text: "top-down", anchor: "middle" },
      { x: 398, y: 248, text: "bottom-up", anchor: "middle" },
      { x: 342, y: 270, text: "neck", anchor: "middle" },
      { x: 512, y: 248, text: "head", anchor: "middle" },
      { x: 618, y: 300, text: "output", anchor: "middle" },
    ],
  };
})();

const NARROW: Layout = (() => {
  const xs = [14, 122, 230];
  const [c3, c4, c5] = row(130, 40, xs, 96);
  const [f3, f4, r5] = row(246, 36, xs, 96);
  const [p3, p4, p5] = row(314, 40, xs, 96);
  const [h3, h4, h5] = row(386, 40, xs, 96);
  const [all, post, out] = row(460, 40, xs, 96);
  return {
    w: 340,
    h: 508,
    img: { x: 20, y: 6, w: 84, h: 84 },
    nodes: { c2: { x: 140, y: 30, w: 104, h: 38 }, c3, c4, c5, sppf: { x: 230, y: 190, w: 96, h: 32 }, f3, f4, r5, p3, p4, p5, h3, h4, h5, all, post, out },
    labels: [
      { x: 14, y: 122, text: "backbone", anchor: "start" },
      { x: 14, y: 238, text: "neck, top-down", anchor: "start" },
      { x: 14, y: 306, text: "neck, bottom-up", anchor: "start" },
      { x: 14, y: 378, text: "head", anchor: "start" },
      { x: 14, y: 452, text: "output", anchor: "start" },
    ],
  };
})();

const center = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

/** Point where the ray from the centre of r towards (tx, ty) leaves r. */
function exit(r: Rect, tx: number, ty: number, pad = 2) {
  const c = center(r);
  const dx = tx - c.x;
  const dy = ty - c.y;
  const sx = dx === 0 ? Infinity : (r.w / 2 + pad) / Math.abs(dx);
  const sy = dy === 0 ? Infinity : (r.h / 2 + pad) / Math.abs(dy);
  const s = Math.min(sx, sy);
  return { x: c.x + dx * s, y: c.y + dy * s };
}

// Objects in the picture, as fractions of the image, with the level that detects them.
const OBJECTS = [
  { x: 0.7, y: 0.3, w: 0.1, h: 0.07, stage: 6 },
  { x: 0.1, y: 0.3, w: 0.16, h: 0.46, stage: 7 },
  { x: 0.38, y: 0.46, w: 0.56, h: 0.4, stage: 8 },
];

function Picture({ r, s }: { r: Rect; s: number }) {
  return (
    <g>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={4} fill="currentColor" fillOpacity={0.05} stroke={s === 0 ? PINK : "currentColor"} strokeOpacity={s === 0 ? 1 : 0.5} strokeWidth={s === 0 ? 2.5 : 1.2} />
      <rect x={r.x + 1} y={r.y + r.h * 0.62} width={r.w - 2} height={r.h * 0.38 - 1} fill="currentColor" fillOpacity={0.06} />
      {OBJECTS.map((o, i) => {
        const on = s === o.stage || s === 9;
        return (
          <rect
            key={i}
            x={r.x + o.x * r.w}
            y={r.y + o.y * r.h}
            width={o.w * r.w}
            height={o.h * r.h}
            rx={2}
            fill={on ? AMBER : "currentColor"}
            fillOpacity={on ? 0.35 : 0.18}
            stroke={on ? AMBER : "currentColor"}
            strokeOpacity={on ? 1 : 0.4}
            strokeWidth={on ? 2 : 1}
          />
        );
      })}
      <text x={r.x + r.w / 2} y={r.y + r.h + 15} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.8}>
        {IMG} × {IMG}
      </text>
    </g>
  );
}

function Drawing({ s, L, id }: { s: number; L: Layout; id: string }) {
  const rectOf = (k: Id | "img") => (k === "img" ? L.img : L.nodes[k]);
  return (
    <svg
      viewBox={`0 0 ${L.w} ${L.h}`}
      className={id === "w" ? "mx-auto hidden h-auto w-full max-w-4xl sm:block" : "mx-auto block h-auto w-full max-w-sm sm:hidden"}
    >
      <defs>
        <marker id={`yarch-${id}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="currentColor" />
        </marker>
      </defs>
      {EDGES.map(([a, b, st]) => {
        const ra = rectOf(a);
        const rb = rectOf(b);
        const ca = center(ra);
        const cb = center(rb);
        const p = exit(ra, cb.x, cb.y);
        const q = exit(rb, ca.x, ca.y, 3);
        const lit = s >= st;
        const now = s === st;
        return (
          <line
            key={`${a}-${b}`}
            x1={p.x}
            y1={p.y}
            x2={q.x}
            y2={q.y}
            stroke="currentColor"
            strokeOpacity={now ? 0.95 : lit ? 0.55 : 0.18}
            strokeWidth={now ? 2 : 1.3}
            markerEnd={`url(#yarch-${id})`}
          />
        );
      })}
      {L.labels.map((l) => (
        <text key={l.text} x={l.x} y={l.y} textAnchor={l.anchor} fontSize={12} fill="currentColor" opacity={0.65} fontStyle="italic" stroke="var(--panel)" strokeWidth={4} paintOrder="stroke">
          {l.text}
        </text>
      ))}
      <Picture r={L.img} s={s} />
      {(Object.keys(NODES) as Id[]).map((k) => {
        const n = NODES[k];
        const r = L.nodes[k];
        const lit = s >= n.stage;
        const now = s === n.stage;
        const c = center(r);
        const y0 = c.y - ((n.lines.length - 1) * 15) / 2 + 4.5;
        return (
          <g key={k} opacity={lit ? 1 : 0.35}>
            <rect
              x={r.x}
              y={r.y}
              width={r.w}
              height={r.h}
              rx={6}
              fill={n.color}
              fillOpacity={now ? 0.38 : lit ? 0.18 : 0.06}
              stroke={n.color}
              strokeWidth={now ? 2.5 : 1.3}
            />
            {n.lines.map((t, i) => (
              <text key={i} x={c.x} y={y0 + i * 15} textAnchor="middle" fontSize={i === 0 ? 13 : 12} fontWeight={i === 0 ? 600 : 400} fill="currentColor">
                {t}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

export function YoloArchitectureAnimDiagram() {
  return (
    <AnimatedDiagram
      title="One pass through a modern YOLO"
      steps={steps}
      ariaLabel={`A ${IMG} by ${IMG} image flows through the backbone to feature maps with strides 4 to 32, through the neck's top-down and bottom-up paths to P3, P4 and P5, and into three heads with ${fmt(TOTAL)} prediction points in total.`}
      caption="The generic structure of a modern YOLO detector. s is the stride: how many image pixels one feature-map cell covers."
    >
      {(s) => (
        <>
          <Drawing s={s} L={WIDE} id="w" />
          <Drawing s={s} L={NARROW} id="n" />
        </>
      )}
    </AnimatedDiagram>
  );
}
