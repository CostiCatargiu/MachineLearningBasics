"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { Button, DemoFrame } from "./ui";
import { Stat } from "./gen/controls";
import { MapView, ShapeView } from "./inside/ShapeView";
import { ROI, SIDE, backbone, loadPair, secondLook } from "./inside/twoStage";
import type { Pair } from "./inside/twoStage";
import { KINDS, KIND_COLORS, boxOf, iou, paint } from "./inside/shapes";
import type { Box, Shape } from "./inside/shapes";

const AMBER = "#fbbf24";
const SHAPES: Shape[] = [
  { kind: 2, x: 27, y: 31, r: 14, color: [0.95, 0.76, 0.22] },
  { kind: 0, x: 69, y: 25, r: 8, color: [0.88, 0.3, 0.4] },
  { kind: 1, x: 62, y: 66, r: 12, color: [0.92, 0.95, 0.98] },
  { kind: 0, x: 22, y: 74, r: 4, color: [0.35, 0.85, 0.6] },
];
const PRESETS: [string, Box][] = [
  ["Shifted", { x1: 17, y1: 20, x2: 45, y2: 48 }],
  ["Too large", { x1: 47, y1: 50, x2: 79, y2: 82 }],
  ["Only a part", { x1: 62, y1: 17, x2: 71, y2: 33 }],
  ["Small circle", { x1: 16.5, y1: 69, x2: 25, y2: 79 }],
  ["Shifted too far", { x1: 21, y1: 24, x2: 49, y2: 52 }],
  ["Empty place", { x1: 72, y1: 38, x2: 92, y2: 56 }],
];
const NAMES = ["background", ...KINDS];
const COLORS = ["#94a3b8", ...KIND_COLORS];

const picture = (() => {
  const img = new Float32Array(3 * SIDE * SIDE);
  const n = SIDE * SIDE;
  for (let i = 0; i < n; i++) {
    const t = Math.floor(i / SIDE) / SIDE;
    img[i] = 0.16 + 0.1 * t;
    img[n + i] = 0.3 + 0.12 * t;
    img[2 * n + i] = 0.42 + 0.1 * t;
  }
  paint(img, SHAPES, SIDE, 3);
  return img;
})();
const fit = (b: Box) => Math.max(...SHAPES.map((s) => iou(boxOf(s), b)));

/** The second stage alone: a box goes in, a class and a corrected box come out. */
export function SecondLookDemo() {
  const [net, setNet] = useState<Pair | null>(null);
  const [failed, setFailed] = useState(false);
  const [box, setBox] = useState<Box>(PRESETS[0][1]);
  const [past, setPast] = useState<Box[]>([]);
  const grab = useRef<{ size: boolean; x: number; y: number; b: Box } | null>(null);
  useEffect(() => {
    let on = true;
    loadPair().then(
      (n) => on && setNet(n),
      () => on && setFailed(true),
    );
    return () => {
      on = false;
    };
  }, []);
  const maps = useMemo(() => (net ? backbone(net.two, picture) : null), [net]);
  const look = useMemo(() => (net && maps ? secondLook(net.two, maps, box) : null), [net, maps, box]);
  const best = look ? look.p.indexOf(Math.max(...look.p)) : 0;
  const strong = useMemo(() => {
    if (!look) return [];
    const m = ROI * ROI;
    return Array.from({ length: 64 }, (_, c) => {
      const v = Array.from(look.crop.subarray(c * m, c * m + m));
      return { c, lo: Math.min(...v), hi: Math.max(...v) };
    })
      .sort((a, b) => b.hi - b.lo - (a.hi - a.lo))
      .slice(0, 6);
  }, [look]);

  const start = (b: Box) => {
    setBox(b);
    setPast([]);
  };
  const place = (e: PointerEvent<SVGSVGElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * SIDE, ((e.clientY - r.top) / r.height) * SIDE];
  };
  const down = (e: PointerEvent<SVGSVGElement>) => {
    const [x, y] = place(e);
    const size = Math.hypot(x - box.x2, y - box.y2) < 5;
    if (!size && (x < box.x1 || x > box.x2 || y < box.y1 || y > box.y2)) return;
    grab.current = { size, x, y, b: box };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const g = grab.current;
    if (!g) return;
    const [x, y] = place(e);
    const { b } = g;
    if (g.size) start({ ...b, x2: Math.min(SIDE, Math.max(b.x1 + 4, b.x2 + x - g.x)), y2: Math.min(SIDE, Math.max(b.y1 + 4, b.y2 + y - g.y)) });
    else {
      const dx = Math.min(SIDE - b.x2, Math.max(-b.x1, x - g.x));
      const dy = Math.min(SIDE - b.y2, Math.max(-b.y1, y - g.y));
      start({ x1: b.x1 + dx, y1: b.y1 + dy, x2: b.x2 + dx, y2: b.y2 + dy });
    }
  };
  const line = [...past, box].map(fit);
  if (look) line.push(fit(look.box));
  const points = line.slice(-6);
  const rect = (b: Box, color: string, dash = false, w = 0.9) => <rect x={b.x1} y={b.y1} width={b.x2 - b.x1} height={b.y2 - b.y1} fill="none" stroke={color} strokeWidth={w} strokeDasharray={dash ? "2.4 1.6" : undefined} />;
  const before = fit(box);
  const after = look ? fit(look.box) : 0;

  return (
    <DemoFrame title="What the second stage does with one box" subtitle="You are the first stage: drag the dashed box, or pull its corner, and propose a place. The trained second stage answers at once.">
      <div data-demo="second-look" data-ready={!!look} data-class={NAMES[best]} data-iou={`${before.toFixed(2)}/${after.toFixed(2)}`} data-looks={past.length + 1} className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-foreground/80">Propose</span>
          {PRESETS.map(([name, b]) => (
            <Button key={name} onClick={() => start(b)}>
              {name}
            </Button>
          ))}
          {failed && <span className="text-sm text-rose-300">The network could not be loaded.</span>}
        </div>
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <div>
            <div className="relative">
              <ShapeView img={picture} side={SIDE} dets={[]} size={480} title="Four shapes, your proposal and the corrected box" />
              <svg viewBox={`0 0 ${SIDE} ${SIDE}`} className="absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={() => (grab.current = null)} aria-hidden>
                {rect(box, "#0b1020", false, 1.6)}
                {rect(box, AMBER, true)}
                <circle cx={box.x2} cy={box.y2} r={2} fill={AMBER} stroke="#0b1020" strokeWidth={0.5} />
                {look && best > 0 && (
                  <>
                    {rect(look.box, "#0b1020", false, 2)}
                    {rect(look.box, COLORS[best], false, 1.1)}
                  </>
                )}
              </svg>
            </div>
            <p className="mt-2 text-sm text-foreground/80">Dashed yellow: your proposal. Solid: the box after the second look.</p>
          </div>
          <div className="space-y-4">
            <div>
              <p className="mb-1.5 text-sm font-semibold">Cut out of the maps, always 5 × 5 values</p>
              <div className="grid grid-cols-6 gap-1.5">{look && strong.map((s) => <MapView key={s.c} data={look.crop} at={s.c} n={ROI} lo={s.lo} hi={s.hi} title={`Map ${s.c + 1} inside the proposal`} />)}</div>
              <p className="mt-1 text-sm text-foreground/75">6 of the 64 maps, those that change most inside the box</p>
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-semibold">What is it?</p>
              {NAMES.map((name, i) => (
                <div key={name} className="flex items-center gap-3 text-sm">
                  <span className="w-24 shrink-0">{name}</span>
                  <span className="h-3 min-w-0 flex-1 overflow-hidden rounded bg-soft">
                    <span className="block h-full" style={{ width: `${100 * (look?.p[i] ?? 0)}%`, backgroundColor: COLORS[i] }} />
                  </span>
                  <span className="w-10 text-right tabular-nums">{(look?.p[i] ?? 0).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="IoU of the proposal">{before.toFixed(2)}</Stat>
              <Stat label="IoU after the look" tone={best && after > before + 0.005 ? "good" : undefined}>
                {best ? after.toFixed(2) : "dropped"}
              </Stat>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                primary={best > 0}
                disabled={!look || best === 0}
                onClick={() => {
                  if (!look) return;
                  setPast([...past, box]);
                  setBox(look.box);
                }}
              >
                Look again from there
              </Button>
              {past.length > 0 && <Button onClick={() => start(past[0])}>Back to my proposal</Button>}
            </div>
            {past.length > 0 && (
              <div className="rounded-xl bg-inset p-2">
                <svg viewBox="0 0 400 120" className="h-auto w-full" role="img" aria-label={`IoU after each look: ${points.map((v) => v.toFixed(2)).join(", ")}`}>
                  {[0, 0.5, 1].map((v) => (
                    <g key={v}>
                      <line x1={40} x2={390} y1={92 - v * 78} y2={92 - v * 78} stroke="currentColor" strokeOpacity={v ? 0.2 : 0.5} />
                      <text x={32} y={96 - v * 78} fontSize={13} textAnchor="end" fill="currentColor" opacity={0.75}>
                        {v}
                      </text>
                    </g>
                  ))}
                  <polyline points={points.map((v, i) => `${70 + i * 58},${92 - v * 78}`).join(" ")} fill="none" stroke="#a78bfa" strokeWidth={2.5} />
                  {points.map((v, i) => (
                    <g key={i}>
                      <circle cx={70 + i * 58} cy={92 - v * 78} r={4} fill="#a78bfa" />
                      <text x={70 + i * 58} y={112} fontSize={13} textAnchor="middle" fill="currentColor" opacity={0.8}>
                        {v.toFixed(2)}
                      </text>
                    </g>
                  ))}
                </svg>
                <p className="px-2 pb-1 text-sm text-foreground/80">IoU after each look, from the oldest on the left</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
