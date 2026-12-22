"use client";

import type { ReactNode } from "react";
import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The worked example of lesson 21: one box on P5 (stride 32), described with an anchor, with four
// distances from an anchor point, and with a DFL distribution for one side.
const STRIDE = 32;
const CELL = { cx: 6, cy: 4 };
const T = { x: 0.2, y: -0.4, w: 0.3, h: -0.1 };
const ANCHOR = { w: 116, h: 90 };
const sig = (v: number) => 1 / (1 + Math.exp(-v));
const BX = sig(T.x) + CELL.cx;
const BY = sig(T.y) + CELL.cy;
const BW = ANCHOR.w * Math.exp(T.w);
const BH = ANCHOR.h * Math.exp(T.h);
const PX = BX * STRIDE;
const PY = BY * STRIDE;
const BOX = { x1: PX - BW / 2, y1: PY - BH / 2, x2: PX + BW / 2, y2: PY + BH / 2 };
// The anchor point (centre of the cell) and its four distances.
const AP = { x: (CELL.cx + 0.5) * STRIDE, y: (CELL.cy + 0.5) * STRIDE };
const DIST = { l: AP.x - BOX.x1, t: AP.y - BOX.y1, r: BOX.x2 - AP.x, b: BOX.y2 - AP.y };
const BINS = 16;
const PROBS = Array.from({ length: BINS }, (_, i) => ({ 1: 0.1, 2: 0.5, 3: 0.3, 4: 0.1 })[i] ?? 0);
const EXPECT = PROBS.reduce((a, p, i) => a + p * i, 0);

const f = (v: number, d = 1) => v.toFixed(d);
const pt = (x: number, y: number, d = 1) => `(${f(x, d)}, ${f(y, d)})`;

const steps: AnimStep[] = [
  { label: `The object's box runs from ${pt(BOX.x1, BOX.y1)} to ${pt(BOX.x2, BOX.y2)} pixels. The grid is P5, with stride ${STRIDE}.`, ms: 2200 },
  { label: `With anchors, cell (${CELL.cx}, ${CELL.cy}) starts from a ${ANCHOR.w} × ${ANCHOR.h} pixel anchor, centred in the cell.` },
  {
    label: `σ(${T.x}) = ${f(sig(T.x), 3)} and σ(${T.y}) = ${f(sig(T.y), 3)} move the center to (${f(BX, 3)}, ${f(BY, 3)}) cells, which is ${pt(PX, PY)} pixels.`,
    ms: 2600,
  },
  { label: `e^${T.w} and e^${T.h} stretch the anchor to ${f(BW)} × ${f(BH)} pixels. That is the box.`, ms: 2200 },
  { label: `Anchor-free: no anchor shapes. The point at the center of the cell, ${pt(AP.x, AP.y, 0)} pixels, predicts the box.` },
  { label: `It predicts four distances to the sides: l = ${f(DIST.l)}, t = ${f(DIST.t)}, r = ${f(DIST.r)} and b = ${f(DIST.b)} pixels.`, ms: 2400 },
  { label: "With DFL, the left distance is a distribution over 16 bins of 0 to 15 cells: 0.1, 0.5, 0.3 and 0.1 on 1, 2, 3 and 4.", ms: 2600 },
  { label: `Its expected value is ${f(EXPECT)} cells, and ${f(EXPECT)} × ${STRIDE} = ${f(EXPECT * STRIDE)} pixels, close to the true ${f(DIST.l)}.`, ms: 2400 },
  { label: "YOLO26 drops DFL: each side is one number again, trained with an L1 loss, so export and quantization get simpler.", ms: 2600 },
];

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";
const MONO = { fontFamily: "var(--font-geist-mono), ui-monospace, monospace" };

// Crop of the image shown: columns 3 to 9 and rows 2 to 6 of the stride-32 grid.
const C0 = 3;
const R0 = 2;
const NC = 7;
const NR = 5;

function Crop({ s, ox, oy, k }: { s: number; ox: number; oy: number; k: number }) {
  const X = (v: number) => ox + (v - C0 * STRIDE) * k;
  const Y = (v: number) => oy + (v - R0 * STRIDE) * k;
  const cellPx = STRIDE * k;
  const anchorOn = s >= 1 && s <= 3;
  const shift = s >= 2 ? { x: (PX - AP.x) * k, y: (PY - AP.y) * k } : { x: 0, y: 0 };
  const scale = s >= 3 ? { x: BW / ANCHOR.w, y: BH / ANCHOR.h } : { x: 1, y: 1 };
  const pointOn = s >= 4;
  const linesOn = s >= 5;
  const lines = [
    { key: "l", x2: X(BOX.x1), y2: Y(AP.y), v: DIST.l },
    { key: "t", x2: X(AP.x), y2: Y(BOX.y1), v: DIST.t },
    { key: "r", x2: X(BOX.x2), y2: Y(AP.y), v: DIST.r },
    { key: "b", x2: X(AP.x), y2: Y(BOX.y2), v: DIST.b },
  ];
  return (
    <g>
      <rect x={ox} y={oy} width={NC * cellPx} height={NR * cellPx} fill="currentColor" fillOpacity={0.04} />
      <rect
        x={X(CELL.cx * STRIDE)}
        y={Y(CELL.cy * STRIDE)}
        width={cellPx}
        height={cellPx}
        fill={AMBER}
        fillOpacity={s >= 1 && s <= 5 ? 0.28 : 0.08}
        stroke={AMBER}
        strokeOpacity={s >= 1 ? 0.9 : 0.3}
        strokeWidth={1.5}
      />
      {Array.from({ length: NC + 1 }, (_, i) => (
        <line key={`v${i}`} x1={ox + i * cellPx} y1={oy} x2={ox + i * cellPx} y2={oy + NR * cellPx} stroke="currentColor" strokeOpacity={0.22} />
      ))}
      {Array.from({ length: NR + 1 }, (_, i) => (
        <line key={`h${i}`} x1={ox} y1={oy + i * cellPx} x2={ox + NC * cellPx} y2={oy + i * cellPx} stroke="currentColor" strokeOpacity={0.22} />
      ))}
      {Array.from({ length: NC }, (_, i) => (
        <text key={`cl${i}`} x={ox + (i + 0.5) * cellPx} y={oy - 5} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.6}>
          {C0 + i}
        </text>
      ))}
      {Array.from({ length: NR }, (_, i) => (
        <text key={`rl${i}`} x={ox - 6} y={oy + (i + 0.5) * cellPx + 4} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.6}>
          {R0 + i}
        </text>
      ))}
      <rect
        x={X(BOX.x1)}
        y={Y(BOX.y1)}
        width={BW * k}
        height={BH * k}
        fill={GREEN}
        fillOpacity={0.1}
        stroke={GREEN}
        strokeWidth={2}
        strokeDasharray={s === 3 ? undefined : "6 4"}
      />
      <rect
        x={X(AP.x - ANCHOR.w / 2)}
        y={Y(AP.y - ANCHOR.h / 2)}
        width={ANCHOR.w * k}
        height={ANCHOR.h * k}
        fill={VIOLET}
        fillOpacity={0.14}
        stroke={VIOLET}
        strokeWidth={2.5}
        vectorEffect="non-scaling-stroke"
        opacity={anchorOn ? 1 : 0}
        style={{ transform: `translate(${shift.x}px, ${shift.y}px) scale(${scale.x}, ${scale.y})`, transformOrigin: "center" }}
      />
      <circle
        cx={X(AP.x)}
        cy={Y(AP.y)}
        r={4.5}
        fill={VIOLET}
        opacity={anchorOn ? 1 : 0}
        style={{ transform: `translate(${shift.x}px, ${shift.y}px)` }}
      />
      {lines.map((l) => {
        const hot = (s === 6 || s === 7) && l.key === "l";
        const on = linesOn && (s < 6 || s > 7 || l.key === "l");
        return (
          <g key={l.key} opacity={on ? 1 : 0}>
            <line x1={X(AP.x)} y1={Y(AP.y)} x2={l.x2} y2={l.y2} stroke={hot ? PINK : CYAN} strokeWidth={hot ? 3 : 2} />
            <text
              x={(X(AP.x) + l.x2) / 2 + (l.key === "t" || l.key === "b" ? 8 : 0)}
              y={(Y(AP.y) + l.y2) / 2 + (l.key === "l" || l.key === "r" ? -6 : 4)}
              textAnchor={l.key === "t" || l.key === "b" ? "start" : "middle"}
              fontSize={13}
              fontWeight={600}
              fill="currentColor"
            >
              {l.key}
            </text>
          </g>
        );
      })}
      <circle cx={X(AP.x)} cy={Y(AP.y)} r={5} fill={CYAN} stroke="currentColor" strokeWidth={1} opacity={pointOn ? 1 : 0} />
    </g>
  );
}

function Card({ x, y, w, h, title, active, done, children }: { x: number; y: number; w: number; h: number; title: string; active: boolean; done: boolean; children?: ReactNode }) {
  return (
    <g opacity={active ? 1 : done ? 0.75 : 0.4}>
      <rect x={x} y={y} width={w} height={h} rx={8} fill="currentColor" fillOpacity={active ? 0.08 : 0.03} stroke="currentColor" strokeOpacity={active ? 0.6 : 0.2} strokeWidth={active ? 1.5 : 1} />
      <text x={x + 10} y={y + 18} fontSize={13} fontWeight={700} fill="currentColor">
        {title}
      </text>
      {children}
    </g>
  );
}

function Panel({ s, x, y, w }: { s: number; x: number; y: number; w: number }) {
  const line = (on: boolean, yy: number, text: string, color?: string) => (
    <text x={x + 12} y={yy} fontSize={13} fill={color ?? "currentColor"} opacity={on ? 1 : 0} style={MONO}>
      {text}
    </text>
  );
  const barW = (w - 24) / BINS;
  const barTop = y + 160;
  const barH = 60;
  const ex = x + 12 + (EXPECT + 0.5) * barW;
  return (
    <g>
      <Card x={x} y={y} w={w} h={84} title="1. Anchor offsets (YOLOv2 to v7)" active={s >= 1 && s <= 3} done={s > 3}>
        {line(s >= 1, y + 38, `anchor ${ANCHOR.w} × ${ANCHOR.h} at cell (${CELL.cx}, ${CELL.cy})`)}
        {line(s >= 2, y + 56, `center (${f(BX, 3)}, ${f(BY, 3)}) cells`)}
        {line(s >= 3, y + 74, `size ${f(BW)} × ${f(BH)} px`)}
      </Card>
      <Card x={x} y={y + 92} w={w} h={46} title="2. Four distances (YOLOX, v8+)" active={(s >= 4 && s <= 5) || s === 8} done={s > 5}>
        {line(s >= 5, y + 92 + 36, `l ${f(DIST.l)}  t ${f(DIST.t)}  r ${f(DIST.r)}  b ${f(DIST.b)} px`)}
      </Card>
      <Card x={x} y={y + 146} w={w} h={118} title={s === 8 ? "3. DFL: removed in YOLO26" : "3. l as a distribution (DFL)"} active={s >= 6} done={false}>
        {PROBS.map((p, i) => (
          <rect
            key={i}
            x={x + 12 + i * barW + 1.5}
            y={barTop + 14}
            width={barW - 3}
            height={barH}
            rx={2}
            fill={i >= 1 && i <= 4 ? PINK : "currentColor"}
            fillOpacity={i >= 1 && i <= 4 ? 0.75 : 0.3}
            style={{ transform: `scaleY(${s >= 6 && s <= 7 ? Math.max(p / 0.5, 0.03) : 0.03})`, transformOrigin: "bottom" }}
          />
        ))}
        {[0, 5, 10, 15].map((i) => (
          <text key={i} x={x + 12 + (i + 0.5) * barW} y={barTop + barH + 28} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.65}>
            {i}
          </text>
        ))}
        <g opacity={s === 7 ? 1 : 0}>
          <line x1={ex} y1={barTop + 6} x2={ex} y2={barTop + barH + 16} stroke={CYAN} strokeWidth={2} strokeDasharray="4 3" />
          <text x={ex + 6} y={barTop + 24} fontSize={13} fill="currentColor" style={MONO}>
            E = {f(EXPECT)} cells = {f(EXPECT * STRIDE)} px
          </text>
        </g>
        <text x={x + w / 2} y={barTop + 50} textAnchor="middle" fontSize={13} fill="currentColor" opacity={s === 8 ? 1 : 0}>
          one number per side, L1 loss
        </text>
      </Card>
    </g>
  );
}

export function BoxEncodingAnimDiagram() {
  return (
    <AnimatedDiagram
      title="One box, three descriptions"
      steps={steps}
      ariaLabel={`The same box on a stride-${STRIDE} grid described three ways: an anchor of ${ANCHOR.w} by ${ANCHOR.h} pixels shifted and stretched by four offsets, four distances from the cell's anchor point, and the left distance as a distribution over 16 bins with expected value ${f(EXPECT)} cells.`}
    >
      {(s) => (
        <>
          <svg viewBox="0 0 640 290" className="mx-auto hidden h-auto w-full max-w-4xl sm:block">
            <Crop s={s} ox={28} oy={34} k={1.15} />
            <Panel s={s} x={318} y={16} w={314} />
          </svg>
          <svg viewBox="0 0 340 512" className="mx-auto block h-auto w-full max-w-sm sm:hidden">
            <Crop s={s} ox={26} oy={22} k={1.3} />
            <Panel s={s} x={8} y={238} w={324} />
          </svg>
        </>
      )}
    </AnimatedDiagram>
  );
}
