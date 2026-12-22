"use client";

import { useMemo, useState } from "react";
import { Button, DemoFrame, Slider } from "./ui";
import { CANDIDATES, COLS, OBJECTS, ROWS, STRIDE, assign } from "./yolo/taskAligned";

const PRESETS = [
  { label: "Default (YOLOv8 to v12)", alpha: 0.5, beta: 6, k: 10 },
  { label: "Weapons study", alpha: 0.7, beta: 4, k: 13 },
  { label: "β = 1", alpha: 0.5, beta: 1, k: 10 },
];

const Z = 3; // SVG units per image pixel
const CELL = STRIDE * Z;

export function TaskAlignedDemo() {
  const [alpha, setAlpha] = useState(0.5);
  const [beta, setBeta] = useState(6);
  const [k, setK] = useState(10);
  const [sel, setSel] = useState<number | null>(null);

  const { t, objs } = useMemo(() => assign(alpha, beta, k), [alpha, beta, k]);
  const rank = useMemo(() => {
    const r = new Map<number, number>();
    objs.forEach((o) => o.top.forEach((i, j) => r.set(i, j + 1)));
    return r;
  }, [objs]);

  const picked = sel === null ? null : CANDIDATES[sel];

  return (
    <DemoFrame
      title="Task-aligned assignment: which points learn each object?"
      subtitle={
        <>
          Every square is an anchor point (stride {STRIDE}) inside a box. Its color shows the alignment t = s<sup>α</sup> · u<sup>β</sup>, relative to the best point of the
          same object. Ringed points are the top k: the positives. Tap or hover a point to see its numbers.
        </>
      }
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Button
            key={p.label}
            primary={p.alpha === alpha && p.beta === beta && p.k === k}
            onClick={() => {
              setAlpha(p.alpha);
              setBeta(p.beta);
              setK(p.k);
            }}
          >
            {p.label}: α {p.alpha}, β {p.beta}, k {p.k}
          </Button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          <svg viewBox={`0 0 ${COLS * CELL} ${ROWS * CELL}`} className="h-auto w-full rounded-lg border border-border" role="img" aria-label="Anchor points of two objects colored by their alignment metric, with the top k ringed">
            <rect width={COLS * CELL} height={ROWS * CELL} fill="currentColor" fillOpacity={0.03} />
            {Array.from({ length: COLS * ROWS }, (_, i) => {
              const c = i % COLS;
              const r = Math.floor(i / COLS);
              return <circle key={i} cx={(c + 0.5) * CELL} cy={(r + 0.5) * CELL} r={1.6} fill="currentColor" opacity={0.25} />;
            })}
            {CANDIDATES.map((c, i) => {
              const o = objs[c.obj];
              const rel = t[i] / o.tMax;
              const pos = rank.has(i);
              return (
                <g key={i} onMouseEnter={() => setSel(i)} onClick={() => setSel(i)} className="cursor-pointer">
                  <rect
                    x={c.col * CELL + 1.5}
                    y={c.row * CELL + 1.5}
                    width={CELL - 3}
                    height={CELL - 3}
                    rx={3}
                    fill={OBJECTS[c.obj].color}
                    fillOpacity={0.06 + 0.84 * rel}
                    stroke={pos ? "currentColor" : sel === i ? OBJECTS[c.obj].color : "none"}
                    strokeWidth={pos ? 2.5 : 2}
                  />
                </g>
              );
            })}
            {OBJECTS.map((o) => (
              <rect
                key={o.name}
                x={o.box.x1 * Z}
                y={o.box.y1 * Z}
                width={(o.box.x2 - o.box.x1) * Z}
                height={(o.box.y2 - o.box.y1) * Z}
                fill="none"
                stroke={o.color}
                strokeWidth={2.5}
                strokeDasharray="8 5"
                pointerEvents="none"
              />
            ))}
          </svg>
          <p className="mt-2 min-h-[2.5rem] font-mono text-sm text-foreground/80" aria-live="polite">
            {picked && sel !== null ? (
              <>
                {OBJECTS[picked.obj].name}, point ({picked.col}, {picked.row}): s = {picked.s.toFixed(2)}, u = {picked.u.toFixed(2)}, t = {t[sel].toPrecision(3)},{" "}
                {(t[sel] / objs[picked.obj].tMax).toFixed(2)} of the best. {rank.has(sel) ? `Positive, rank ${rank.get(sel)}.` : "Not in the top k."}
              </>
            ) : (
              "Hover or tap a colored square."
            )}
          </p>
        </div>

        <div className="space-y-4">
          <Slider label="α (weight of the class score s)" value={alpha} min={0} max={2} step={0.1} onChange={setAlpha} format={(v) => v.toFixed(1)} />
          <Slider label="β (weight of the IoU u)" value={beta} min={0} max={8} step={0.5} onChange={setBeta} format={(v) => v.toFixed(1)} />
          <Slider label="k (positives per object)" value={k} min={1} max={20} step={1} onChange={(v) => setK(Math.round(v))} format={(v) => String(Math.round(v))} />

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-foreground/60">
                  <th className="py-1 pr-2 font-medium"></th>
                  <th className="py-1 pr-2 font-medium">points</th>
                  <th className="py-1 pr-2 font-medium">positives</th>
                  <th className="py-1 font-medium">effective</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {OBJECTS.map((o, j) => (
                  <tr key={o.name} className="border-t border-border" data-obj={j}>
                    <td className="py-1.5 pr-2 font-sans">
                      <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: o.color }} />
                      {o.name}
                      <span className="block text-xs text-foreground/60">
                        {o.box.x2 - o.box.x1} × {o.box.y2 - o.box.y1} px
                      </span>
                    </td>
                    <td className="py-1.5 pr-2">{objs[j].points.length}</td>
                    <td className="py-1.5 pr-2" data-positives>
                      {objs[j].top.length}
                    </td>
                    <td className="py-1.5" data-effective>
                      {objs[j].effective.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs leading-relaxed text-foreground/70">
            Positives = min(k, points). Effective = the sum of t / t<sub>max</sub> over the positives. Each positive learns a target score scaled by t / t<sub>max</sub>, so a
            positive with a tiny t barely trains.
          </p>
        </div>
      </div>
    </DemoFrame>
  );
}
