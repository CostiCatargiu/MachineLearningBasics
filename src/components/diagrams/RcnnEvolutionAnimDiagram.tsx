"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { AMBER, CYAN, GREEN, PINK, VIOLET } from "./palette";

const steps: AnimStep[] = [
  { label: <><b>R-CNN</b>: selective search, a classic algorithm, proposes about 2,000 regions.</> },
  { label: <>Each region is cut out and goes through the CNN on its own: <b>2,000 passes</b> for one image. That is the slow part.</> },
  { label: <><b>Fast R-CNN</b> turns the order around: first one CNN pass over the whole image…</> },
  { label: <>…then each proposal is cropped from the shared feature map with RoI pooling. The CNN runs <b>once</b>.</> },
  { label: <>Now selective search is the slow part: about 2 seconds per image on a CPU.</> },
  { label: <><b>Faster R-CNN</b> replaces it with a small network, the RPN, that reads the <b>same</b> feature map.</> },
  { label: <>The proposals are almost free, and everything is one network. Each detector removed the bottleneck of the one before.</> },
];

type Box = { t: string; sub: string; c: string; at: number; slow?: [number, number]; w: number };
const ROWS: { name: string; year: string; from: number; boxes: Box[] }[] = [
  {
    name: "R-CNN",
    year: "2014",
    from: 0,
    boxes: [
      { t: "Selective search", sub: "2,000 proposals", c: AMBER, at: 0, w: 148 },
      { t: "CNN on each crop", sub: "2,000 passes", c: VIOLET, at: 1, slow: [1, 9], w: 184 },
      { t: "Classify", sub: "SVMs, box fix", c: GREEN, at: 1, w: 116 },
    ],
  },
  {
    name: "Fast R-CNN",
    year: "2015",
    from: 2,
    boxes: [
      { t: "CNN once", sub: "shared feature map", c: VIOLET, at: 2, w: 148 },
      { t: "Selective search", sub: "about 2 s on a CPU", c: AMBER, at: 3, slow: [4, 9], w: 146 },
      { t: "RoI pooling", sub: "7 × 7 each", c: CYAN, at: 3, w: 104 },
      { t: "Head", sub: "class + box", c: GREEN, at: 3, w: 94 },
    ],
  },
  {
    name: "Faster R-CNN",
    year: "2015",
    from: 5,
    boxes: [
      { t: "CNN once", sub: "shared feature map", c: VIOLET, at: 5, w: 148 },
      { t: "RPN", sub: "learned proposals", c: PINK, at: 5, w: 146 },
      { t: "RoI pooling", sub: "7 × 7 each", c: CYAN, at: 5, w: 104 },
      { t: "Head", sub: "class + box", c: GREEN, at: 5, w: 94 },
    ],
  },
];

export function RcnnEvolutionAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="From R-CNN to Faster R-CNN: remove the slowest part"
      steps={steps}
      ariaLabel="Three rows. R-CNN: selective search, then a CNN pass for each of 2,000 crops, then classification. Fast R-CNN: one CNN pass, selective search, RoI pooling and a head. Faster R-CNN: one CNN pass, a region proposal network on the same feature map, RoI pooling and a head."
      caption="The pink outline marks the slowest part of each design, which the next one removes."
    >
      {(s) => (
        <svg viewBox="0 0 760 300" className="mx-auto h-auto w-full max-w-4xl">
          <defs>
            <marker id="rcnn-evo-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
            </marker>
          </defs>
          {ROWS.map((r, ri) => {
            const y = 22 + ri * 94;
            const xs = r.boxes.map((_, i) => 160 + r.boxes.slice(0, i).reduce((a, b) => a + b.w + 24, 0));
            return (
              <g key={r.name} opacity={s >= r.from ? 1 : 0.12}>
                <text x={14} y={y + 34} fontSize={17} fontWeight={700} fill="currentColor">
                  {r.name}
                </text>
                <text x={14} y={y + 53} fontSize={13.5} fill="currentColor" opacity={0.65}>
                  {r.year}
                </text>
                {r.boxes.map((b, i) => {
                  const x = xs[i];
                  const slow = b.slow && s >= b.slow[0] && s <= b.slow[1];
                  return (
                    <g key={i} opacity={s >= b.at ? 1 : 0.15}>
                      {b.t === "CNN on each crop" &&
                        [3, 2, 1].map((k) => <rect key={k} x={x + k * 4} y={y - k * 4} width={b.w - 12} height={62} rx={10} fill={b.c} fillOpacity={0.08} stroke={b.c} strokeOpacity={0.6} />)}
                      <rect
                        x={x}
                        y={y}
                        width={b.t === "CNN on each crop" ? b.w - 12 : b.w}
                        height={62}
                        rx={10}
                        fill={b.c}
                        fillOpacity={0.2}
                        stroke={slow ? PINK : b.c}
                        strokeWidth={slow ? 4 : 1.8}
                      />
                      <text x={x + (b.t === "CNN on each crop" ? b.w - 12 : b.w) / 2} y={y + 27} textAnchor="middle" fontSize={14.5} fontWeight={700} fill="currentColor">
                        {b.t}
                      </text>
                      <text x={x + (b.t === "CNN on each crop" ? b.w - 12 : b.w) / 2} y={y + 47} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.75}>
                        {b.sub}
                      </text>
                      {i > 0 && <line x1={x - 22} x2={x - 3} y1={y + 31} y2={y + 31} stroke="currentColor" strokeWidth={1.8} markerEnd="url(#rcnn-evo-arrow)" />}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      )}
    </AnimatedDiagram>
  );
}
