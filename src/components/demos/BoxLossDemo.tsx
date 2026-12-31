"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { Button, DemoFrame } from "./ui";
import { Choice, Stat } from "./gen/controls";
import { LOSSES, loss, parts, slope, step } from "./inside/boxloss";
import type { B, LossId } from "./inside/boxloss";

const S = 400;
const STEPS = 300;
const STARTS: { name: string; p: B; t: B }[] = [
  { name: "They overlap", p: { x: 0.38, y: 0.4, w: 0.34, h: 0.26 }, t: { x: 0.55, y: 0.52, w: 0.3, h: 0.4 } },
  { name: "No overlap", p: { x: 0.2, y: 0.22, w: 0.22, h: 0.18 }, t: { x: 0.68, y: 0.66, w: 0.26, h: 0.34 } },
  { name: "One inside the other", p: { x: 0.36, y: 0.36, w: 0.16, h: 0.16 }, t: { x: 0.52, y: 0.52, w: 0.56, h: 0.56 } },
  { name: "Right place, wrong shape", p: { x: 0.5, y: 0.5, w: 0.56, h: 0.2 }, t: { x: 0.5, y: 0.5, w: 0.2, h: 0.56 } },
];

/** Four ways to measure how wrong a box is, and where each one pushes the box during training. */
export function BoxLossDemo() {
  const [id, setId] = useState<LossId>("ciou");
  const [t, setT] = useState<B>(STARTS[0].t);
  const [start, setStart] = useState<B>(STARTS[0].p);
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const grab = useRef<{ who: "p" | "t" | "ps" | "ts"; dx: number; dy: number } | null>(null);

  const paths = useMemo(
    () =>
      Object.fromEntries(
        LOSSES.map((l) => {
          const all = [start];
          for (let i = 0; i < STEPS; i++) all.push(step(l.id, all[i], t));
          return [l.id, all];
        }),
      ) as Record<LossId, B[]>,
    [start, t],
  );
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => (k < STEPS ? setK(Math.min(STEPS, k + 3)) : setPlaying(false)), 33);
    return () => clearTimeout(timer);
  }, [playing, k]);

  const p = paths[id][k];
  const q = parts(p, t);
  const g = slope(id, p, t);
  const flat = Math.hypot(g.x, g.y, g.w, g.h) < 1e-6 && q.iou < 0.999;
  const place = (e: PointerEvent) => {
    const r = svg.current?.getBoundingClientRect();
    return r ? { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height } : { x: 0, y: 0 };
  };
  const down = (who: "p" | "t" | "ps" | "ts", e: PointerEvent) => {
    const m = place(e);
    const b = who[0] === "p" ? p : t;
    grab.current = who.length > 1 ? { who, dx: 0, dy: 0 } : { who, dx: b.x - m.x, dy: b.y - m.y };
    svg.current?.setPointerCapture(e.pointerId);
    setPlaying(false);
    if (who[0] === "p") setStart(p);
    setK(0);
    e.stopPropagation();
  };
  const move = (e: PointerEvent) => {
    const h = grab.current;
    if (!h) return;
    const m = place(e);
    const lim = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
    const change = (b: B): B => {
      if (h.who.length === 1) return { ...b, x: lim(m.x + h.dx, 0.05, 0.95), y: lim(m.y + h.dy, 0.05, 0.95) };
      // the corner: the opposite corner stays
      const x1 = b.x - b.w / 2;
      const y1 = b.y - b.h / 2;
      const w = lim(m.x - x1, 0.05, 0.95);
      const hh = lim(m.y - y1, 0.05, 0.95);
      return { x: x1 + w / 2, y: y1 + hh / 2, w, h: hh };
    };
    if (h.who[0] === "p") setStart(change);
    else setT(change);
  };
  const box = (b: B) => ({ x: (b.x - b.w / 2) * S, y: (b.y - b.h / 2) * S, width: b.w * S, height: b.h * S });
  const X = (i: number) => 36 + (i / STEPS) * 354;
  const Y = (v: number) => 150 - v * 132;
  const push = Math.hypot(g.x, g.y);
  const color = LOSSES.find((l) => l.id === id)?.color ?? "#fff";

  return (
    <DemoFrame title="How wrong is this box?" subtitle="The training pushes the predicted box downhill on a loss. Drag both boxes, pick a loss, and let the box learn. Grey: the true box. Coloured: the prediction.">
      <div data-demo="box-loss" data-iou={q.iou.toFixed(3)} data-k={k} data-final={LOSSES.map((l) => `${l.id}:${parts(paths[l.id][STEPS], t).iou.toFixed(2)}`).join(" ")} className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-foreground/80">Start with</span>
          {STARTS.map((s) => (
            <Button
              key={s.name}
              onClick={() => {
                setStart(s.p);
                setT(s.t);
                setK(0);
                setPlaying(false);
              }}
            >
              {s.name}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Choice<LossId> label="Loss" options={LOSSES.map((l) => [l.id, l.name])} value={id} onChange={setId} />
          <Button
            primary
            onClick={() => {
              if (k >= STEPS) setK(0);
              setPlaying(!playing);
            }}
          >
            {playing ? "Pause" : k >= STEPS ? "Learn again" : "Let it learn"}
          </Button>
          <Button
            onClick={() => {
              setPlaying(false);
              setK(0);
            }}
          >
            Back to the start
          </Button>
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)]">
          <svg ref={svg} viewBox={`0 0 ${S} ${S}`} onPointerMove={move} onPointerUp={() => (grab.current = null)} className="block aspect-square w-full touch-none rounded-xl border border-border bg-inset" role="img" aria-label={`The true box and the predicted box, IoU ${q.iou.toFixed(2)}`}>
            <rect {...box(t)} fill="#94a3b8" fillOpacity={0.3} stroke="#94a3b8" strokeWidth={3} onPointerDown={(e) => down("t", e)} className="cursor-grab" />
            <polyline points={paths[id].slice(0, k + 1).map((b) => `${b.x * S},${b.y * S}`).join(" ")} fill="none" stroke={color} strokeWidth={2} strokeDasharray="3 4" />
            <rect {...box(p)} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={3.5} onPointerDown={(e) => down("p", e)} className="cursor-grab" />
            {push > 1e-4 && q.iou < 0.97 && (
              <g stroke="currentColor" strokeWidth={3} strokeLinecap="round">
                {(() => {
                  const len = Math.min(70, 14 + push * 10);
                  const ux = -g.x / push;
                  const uy = -g.y / push;
                  const ex = p.x * S + ux * len;
                  const ey = p.y * S + uy * len;
                  return (
                    <>
                      <line x1={p.x * S} y1={p.y * S} x2={ex} y2={ey} />
                      <line x1={ex} y1={ey} x2={ex - 10 * ux + 6 * uy} y2={ey - 10 * uy - 6 * ux} />
                      <line x1={ex} y1={ey} x2={ex - 10 * ux - 6 * uy} y2={ey - 10 * uy + 6 * ux} />
                    </>
                  );
                })()}
              </g>
            )}
            {(["ts", "ps"] as const).map((w) => {
              const b = w === "ts" ? t : p;
              return <rect key={w} x={(b.x + b.w / 2) * S - 8} y={(b.y + b.h / 2) * S - 8} width={16} height={16} rx={4} fill={w === "ts" ? "#94a3b8" : color} stroke="#0b1020" onPointerDown={(e) => down(w, e)} className="cursor-nwse-resize" />;
            })}
          </svg>
          <div className="space-y-4">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))] gap-2">
              <Stat label="IoU" tone={q.iou > 0.85 ? "good" : q.iou < 0.05 ? "bad" : undefined}>
                {q.iou.toFixed(2)}
              </Stat>
              <Stat label="Loss">{loss(id, p, t).toFixed(2)}</Stat>
              <Stat label="Training step">{k}</Stat>
            </div>
            <div className="overflow-x-auto rounded-xl bg-inset p-3 font-mono text-sm leading-relaxed whitespace-nowrap">
              <div>1 − IoU = {(1 - q.iou).toFixed(3)}</div>
              {id === "giou" && <div>+ empty part of the box around both = {q.empty.toFixed(3)}</div>}
              {(id === "diou" || id === "ciou") && <div>+ distance of the centres = {q.centre.toFixed(3)}</div>}
              {id === "ciou" && <div>+ difference in shape = {(q.alpha * q.v).toFixed(3)}</div>}
            </div>
            <p className="min-h-10 text-sm">
              {flat ? <strong className="text-rose-300">No slope: moving the box a little changes nothing, so it cannot learn where to go.</strong> : q.iou > 0.95 ? "Almost perfect. The loss is close to 0." : "The arrow shows where the loss pushes the centre of the box."}
            </p>
            <div className="rounded-xl bg-inset p-2">
              <svg viewBox="0 0 400 186" className="h-auto w-full" role="img" aria-label="IoU over the training steps for the four losses">
                {[0, 0.5, 1].map((v) => (
                  <g key={v}>
                    <line x1={36} x2={390} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity={v ? 0.18 : 0.5} />
                    <text x={29} y={Y(v) + 4} fontSize={13} textAnchor="end" fill="currentColor" opacity={0.75}>
                      {v}
                    </text>
                  </g>
                ))}
                {LOSSES.map((l) => (
                  <polyline key={l.id} points={paths[l.id].filter((_, i) => i % 3 === 0).map((b, i) => `${X(i * 3).toFixed(1)},${Y(parts(b, t).iou).toFixed(1)}`).join(" ")} fill="none" stroke={l.color} strokeWidth={l.id === id ? 4 : 2} />
                ))}
                <line x1={X(k)} x2={X(k)} y1={Y(1)} y2={Y(0)} stroke="currentColor" strokeDasharray="4 4" />
                <text x={390} y={172} fontSize={13} textAnchor="end" fill="currentColor" opacity={0.75}>
                  IoU after 0 to {STEPS} steps, from the same start
                </text>
              </svg>
              <div className="flex flex-wrap gap-x-4 gap-y-1 px-2 pb-1 text-sm">
                {LOSSES.map((l) => (
                  <span key={l.id} className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: l.color }} />
                    {l.name}: {parts(paths[l.id][STEPS], t).iou.toFixed(2)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
