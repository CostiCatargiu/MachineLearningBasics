"use client";

import { useMemo, useState } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import { type Box, area, boxH, boxW, intersection, iou } from "./detection/geometry";
import { AMBER, Backdrop, CYAN, GREEN, ObjShape, PINK, RED, VIOLET, center, type Obj } from "./onestage/scene";

const IMG = 320;
const HORIZON = 140;
const RATIOS = [0.5, 1, 2]; // width / height

const LEVELS = [
  { stride: 8, anchor: 32, color: GREEN },
  { stride: 16, anchor: 64, color: CYAN },
  { stride: 32, anchor: 128, color: VIOLET },
];

const BASE: Obj[] = [
  { kind: "person", name: "small person", box: { x1: 236, y1: 112, x2: 252, y2: 146 }, color: PINK },
  { kind: "car", name: "medium car", box: { x1: 138, y1: 148, x2: 212, y2: 194 }, color: AMBER },
  { kind: "car", name: "large car", box: { x1: 12, y1: 180, x2: 168, y2: 300 }, color: RED },
];

const f1 = (v: number) => v.toFixed(1);
const f2 = (v: number) => v.toFixed(2);

function scaled(b: Box, s: number): Box {
  const c = center(b);
  const w = Math.min(IMG - 4, boxW(b) * s);
  const h = Math.min(IMG - 4, boxH(b) * s);
  const cx = Math.min(IMG - w / 2, Math.max(w / 2, c.x));
  const cy = Math.min(IMG - h / 2, Math.max(h / 2, c.y));
  return { x1: Math.round(cx - w / 2), y1: Math.round(cy - h / 2), x2: Math.round(cx + w / 2), y2: Math.round(cy + h / 2) };
}

/** Anchors of one level, placed at the center of the cell that holds point (x, y). */
function anchorsAt(x: number, y: number, stride: number, size: number): Box[] {
  const n = IMG / stride;
  const c = Math.min(n - 1, Math.floor(x / stride));
  const r = Math.min(n - 1, Math.floor(y / stride));
  const ax = (c + 0.5) * stride;
  const ay = (r + 0.5) * stride;
  return RATIOS.map((q) => {
    const w = size * Math.sqrt(q);
    const h = size / Math.sqrt(q);
    return { x1: ax - w / 2, y1: ay - h / 2, x2: ax + w / 2, y2: ay + h / 2 };
  });
}

function analyse(b: Box) {
  const c = center(b);
  const levels = LEVELS.map((L) => {
    const anchors = anchorsAt(c.x, c.y, L.stride, L.anchor);
    const ious = anchors.map((a) => iou(a, b));
    const k = ious.indexOf(Math.max(...ious));
    return { ...L, anchors, best: k, bestIou: ious[k], cellsW: boxW(b) / L.stride, cellsH: boxH(b) / L.stride };
  });
  const assigned = levels.reduce((bi, l, i) => (l.bestIou > levels[bi].bestIou ? i : bi), 0);
  return { levels, assigned };
}

function FeatureMap({ level, objects, sel, assigned }: { level: (typeof LEVELS)[number]; objects: Obj[]; sel: number; assigned: number[] }) {
  const n = IMG / level.stride;
  const cells: { r: number; c: number; o: number; f: number }[] = [];
  objects.forEach((o, oi) => {
    const r0 = Math.max(0, Math.floor(o.box.y1 / level.stride));
    const r1 = Math.min(n - 1, Math.floor((o.box.y2 - 0.001) / level.stride));
    const c0 = Math.max(0, Math.floor(o.box.x1 / level.stride));
    const c1 = Math.min(n - 1, Math.floor((o.box.x2 - 0.001) / level.stride));
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const cell: Box = { x1: c * level.stride, y1: r * level.stride, x2: (c + 1) * level.stride, y2: (r + 1) * level.stride };
        const inter = intersection(cell, o.box);
        if (inter) cells.push({ r, c, o: oi, f: area(inter) / area(cell) });
      }
  });
  const s = objects[sel].box;
  const levelIndex = LEVELS.indexOf(level);
  return (
    <svg viewBox={`-2 -2 ${IMG + 4} ${IMG + 4}`} className="w-full rounded-md bg-inset text-foreground" role="img" aria-label={`Feature map with stride ${level.stride}: ${n} by ${n} cells, shaded by how much of each cell an object covers`}>
      {cells.map((k, i) => (
        <rect
          key={i}
          x={k.c * level.stride}
          y={k.r * level.stride}
          width={level.stride}
          height={level.stride}
          fill={objects[k.o].color}
          fillOpacity={0.12 + 0.8 * k.f}
        />
      ))}
      <g stroke="currentColor" strokeOpacity={n > 20 ? 0.1 : 0.2}>
        {Array.from({ length: n + 1 }, (_, i) => (
          <g key={i}>
            <line x1={i * level.stride} x2={i * level.stride} y1={0} y2={IMG} />
            <line y1={i * level.stride} y2={i * level.stride} x1={0} x2={IMG} />
          </g>
        ))}
      </g>
      <rect
        x={s.x1}
        y={s.y1}
        width={boxW(s)}
        height={boxH(s)}
        fill="none"
        stroke={assigned[sel] === levelIndex ? level.color : "currentColor"}
        strokeOpacity={assigned[sel] === levelIndex ? 1 : 0.6}
        strokeWidth={assigned[sel] === levelIndex ? 4 : 2}
        strokeDasharray={assigned[sel] === levelIndex ? undefined : "6 4"}
      />
    </svg>
  );
}

export function MultiScaleDemo() {
  const [active, setActive] = useState([false, true, false]);
  const [sel, setSel] = useState(0);
  const [scales, setScales] = useState([1, 1, 1]);

  const objects = useMemo(() => BASE.map((o, i) => ({ ...o, box: scaled(o.box, scales[i]) })), [scales]);
  const info = useMemo(() => objects.map((o) => analyse(o.box)), [objects]);
  const assigned = info.map((x) => x.assigned);
  const cur = info[sel];
  const obj = objects[sel];

  const toggle = (i: number) => setActive((a) => a.map((v, j) => (j === i ? !v : v)));
  const setScale = (v: number) => setScales((s) => s.map((x, j) => (j === sel ? v : x)));

  const coarse = cur.levels[2];
  const fine = cur.levels[0];
  const lvl = cur.levels[cur.assigned];
  let story: string;
  if (coarse.cellsW < 1 || coarse.cellsH < 1) {
    story = `On the stride-32 map the ${obj.name} is only ${f1(coarse.cellsW)} × ${f1(coarse.cellsH)} cells. Each cell there summarises a 32 × 32 pixel patch, so the ${obj.name} is blended with the road and buildings around it, and the smallest anchor of that level (128 px) covers it badly (IoU ${f2(coarse.bestIou)}). On the stride-8 map it spans ${f1(fine.cellsW)} × ${f1(fine.cellsH)} cells and stays visible.`;
  } else if (fine.cellsW > 12 || fine.cellsH > 12) {
    story = `On the stride-8 map the ${obj.name} spans ${f1(fine.cellsW)} × ${f1(fine.cellsH)} cells, far more than the 32-pixel anchors there can cover (IoU ${f2(fine.bestIou)}). Each fine cell sees only a small part of it. The stride-32 map, whose cells see a larger part of the image, fits it best.`;
  } else {
    story = `The ${obj.name} spans ${f1(lvl.cellsW)} × ${f1(lvl.cellsH)} cells at stride ${lvl.stride}, and the ${lvl.anchor}-pixel anchors of that level fit it best (IoU ${f2(lvl.bestIou)}). Change its size with the slider and watch it move to another level.`;
  }

  return (
    <DemoFrame
      title="Predicting at several scales"
      subtitle="A one-stage detector such as SSD predicts from several feature maps. Fine maps (small stride) have small anchors for small objects; coarse maps have large anchors for large objects."
    >
      <div data-demo="multi-scale" className="space-y-5">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <svg
              viewBox={`0 0 ${IMG} ${IMG}`}
              className="mx-auto block w-full max-w-[520px] select-none rounded-lg bg-inset text-foreground"
              role="img"
              aria-label="A street scene with a small person, a medium car and a large car, with the grids and anchors of the selected feature-map levels"
            >
              <Backdrop w={IMG} h={IMG} horizon={HORIZON} />
              {objects.map((o, i) => (
                <g key={i} onClick={() => setSel(i)} className="cursor-pointer" opacity={0.9}>
                  <ObjShape o={o} />
                  <rect x={o.box.x1} y={o.box.y1} width={boxW(o.box)} height={boxH(o.box)} fill="transparent" />
                </g>
              ))}
              {LEVELS.map((L, li) =>
                active[li] ? (
                  <g key={L.stride} pointerEvents="none">
                    <g stroke={L.color} strokeOpacity={L.stride === 8 ? 0.22 : 0.35} strokeWidth={L.stride === 8 ? 0.6 : 1}>
                      {Array.from({ length: IMG / L.stride + 1 }, (_, i) => (
                        <g key={i}>
                          <line x1={i * L.stride} x2={i * L.stride} y1={0} y2={IMG} />
                          <line y1={i * L.stride} y2={i * L.stride} x1={0} x2={IMG} />
                        </g>
                      ))}
                    </g>
                    {cur.levels[li].anchors.map((a, k) => (
                      <rect
                        key={k}
                        x={a.x1}
                        y={a.y1}
                        width={boxW(a)}
                        height={boxH(a)}
                        fill="none"
                        stroke={L.color}
                        strokeWidth={k === cur.levels[li].best ? 2.5 : 1.4}
                        strokeDasharray={k === cur.levels[li].best ? undefined : "5 4"}
                      />
                    ))}
                  </g>
                ) : null,
              )}
              {objects.map((o, i) => {
                const L = LEVELS[assigned[i]];
                const on = active[assigned[i]];
                return (
                  <g key={i} pointerEvents="none">
                    <rect
                      x={o.box.x1}
                      y={o.box.y1}
                      width={boxW(o.box)}
                      height={boxH(o.box)}
                      fill={on ? L.color : "none"}
                      fillOpacity={0.12}
                      stroke={on ? L.color : "currentColor"}
                      strokeOpacity={on ? 1 : 0.35}
                      strokeWidth={i === sel ? 3 : 2}
                      strokeDasharray={on ? undefined : "4 3"}
                    />
                    {on && (
                      <g>
                        <rect x={Math.min(o.box.x1, IMG - 62)} y={Math.max(0, o.box.y1 - 14)} width={62} height={14} rx={3} fill={L.color} />
                        <text x={Math.min(o.box.x1, IMG - 62) + 4} y={Math.max(0, o.box.y1 - 14) + 10.5} fontSize={10} fontWeight={600} fill="#0b1020">
                          stride {L.stride}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
              {(() => {
                const c = center(obj.box);
                return <circle cx={c.x} cy={c.y} r={3.5} fill="currentColor" stroke="#0b1020" pointerEvents="none" />;
              })()}
            </svg>
            <p className="mx-auto mt-1.5 max-w-[520px] text-xs text-foreground/55">
              The image is 320 × 320 pixels. For the selected object, each switched-on level shows its three anchors (wide, square, tall) at the
              cell that holds the object&apos;s center; the solid one fits best. An object is filled in the color of the level it is assigned to.
              Click an object to select it.
            </p>
          </div>

          <div className="min-w-0 space-y-4">
            <div>
              <div className="mb-1.5 text-sm text-foreground/80">Feature-map levels (switch on one or more)</div>
              <div className="flex flex-wrap gap-2">
                {LEVELS.map((L, i) => (
                  <button
                    key={L.stride}
                    onClick={() => toggle(i)}
                    aria-pressed={active[i]}
                    className={`rounded-lg border px-3 py-1.5 text-left text-sm transition ${active[i] ? "border-transparent bg-soft-strong" : "border-border bg-soft text-foreground/60"}`}
                    style={active[i] ? { boxShadow: `inset 0 0 0 2px ${L.color}` } : undefined}
                  >
                    <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: L.color }} />
                    stride {L.stride}
                    <span className="block text-xs text-foreground/60">
                      {IMG / L.stride} × {IMG / L.stride} cells, anchor {L.anchor} px
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-sm text-foreground/80">Object</div>
              <div className="flex flex-wrap gap-2">
                {objects.map((o, i) => (
                  <Button key={i} onClick={() => setSel(i)} primary={sel === i}>
                    {o.name}
                  </Button>
                ))}
              </div>
              <div className="mt-3">
                <Slider label={`Size of the ${obj.name}`} value={scales[sel]} min={0.4} max={2.5} step={0.05} onChange={setScale} format={(v) => `× ${v.toFixed(2)}`} />
              </div>
              <p className="mt-1 font-mono text-xs text-foreground/65">
                box {boxW(obj.box)} × {boxH(obj.box)} px
              </p>
            </div>

            <div className="overflow-x-auto rounded-lg bg-inset p-3">
              <table className="w-full text-right text-xs">
                <thead className="text-foreground/55">
                  <tr>
                    <th className="py-0.5 text-left font-medium">level</th>
                    <th className="px-1 font-medium">size in cells</th>
                    <th className="px-1 font-medium">best anchor IoU</th>
                    <th className="pl-1 font-medium">assigned</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {cur.levels.map((l, i) => (
                    <tr key={l.stride} className={`border-t border-border ${i === cur.assigned ? "font-bold" : ""}`}>
                      <td className="py-1 text-left font-sans" style={{ color: l.color }}>
                        stride {l.stride}
                      </td>
                      <td className="px-1">
                        {f1(l.cellsW)} × {f1(l.cellsH)}
                      </td>
                      <td className="px-1">{f2(l.bestIou)}</td>
                      <td className="pl-1">{i === cur.assigned ? "✓" : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-foreground/80" aria-live="polite">
              {story}
            </p>
          </div>
        </div>

        <div>
          <div className="mb-2 text-sm font-medium">What each level sees: the share of every cell that an object covers</div>
          <div className="mx-auto grid max-w-3xl grid-cols-3 gap-3">
            {LEVELS.map((L, i) => (
              <div key={L.stride} className="min-w-0">
                <FeatureMap level={L} objects={objects} sel={sel} assigned={assigned} />
                <div className="mt-1 text-center text-xs">
                  <span className="font-semibold" style={{ color: L.color }}>
                    stride {L.stride}
                  </span>{" "}
                  <span className="text-foreground/60">
                    {IMG / L.stride} × {IMG / L.stride}
                  </span>
                  <div className="font-mono text-foreground/70">
                    {obj.name}: {f1(cur.levels[i].cellsW)} × {f1(cur.levels[i].cellsH)} cells
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
