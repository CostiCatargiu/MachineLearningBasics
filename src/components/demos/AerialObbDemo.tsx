"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DemoFrame, seeded } from "./ui";
import { corners, enclosingBox, obbLabelLine, yoloLabelLine } from "@/lib/rotated";
import { boxArea, buildAerial, CLASS_COLOR, CLASSES, DOTA_INDEX, objectArea, outline, TILE, totals, type AerialObject } from "./obb23/aerial";
import { fmt, pointsAttr, r1, toDeg } from "./obb23/shapes";

type Mode = "upright" | "oriented";

const OBJECTS = buildAerial(seeded(5));

function Scenery() {
  return (
    <g>
      <rect width={TILE} height={TILE} fill="#65a30d" fillOpacity={0.14} />
      {/* parking lot */}
      <rect x={30} y={40} width={290} height={210} rx={6} fill="currentColor" fillOpacity={0.1} />
      {[0, 1].map((row) =>
        Array.from({ length: 9 }, (_, k) => {
          const x = 48 + k * 28 + row * 20;
          const y = 92 + row * 100;
          return <line key={`${row}-${k}`} x1={x} y1={y - 24} x2={x + 14} y2={y + 24} stroke="currentColor" strokeOpacity={0.25} strokeWidth={1.5} />;
        }),
      )}
      {/* roads */}
      <rect x={0} y={262} width={TILE} height={26} fill="currentColor" fillOpacity={0.16} />
      <polygon points="250,450 290,450 640,205 640,170" fill="currentColor" fillOpacity={0.16} />
      {/* apron */}
      <rect x={20} y={320} width={290} height={300} rx={6} fill="currentColor" fillOpacity={0.08} />
      {/* water and quay */}
      <polygon points="590,330 640,330 640,640 470,640" fill="#0ea5e9" fillOpacity={0.22} />
      <polygon points="575,330 590,330 470,640 452,640" fill="currentColor" fillOpacity={0.22} />
      {/* tank farm */}
      <rect x={390} y={30} width={230} height={150} rx={6} fill="currentColor" fillOpacity={0.07} />
    </g>
  );
}

function ObjectShape({ o }: { o: AerialObject }) {
  if (o.cls === "storage tank") {
    return (
      <g>
        <circle cx={o.box.cx} cy={o.box.cy} r={o.box.w / 2} fill="currentColor" fillOpacity={0.3} />
        <circle cx={o.box.cx} cy={o.box.cy} r={r1(o.box.w / 2 - 6)} fill="none" stroke="currentColor" strokeOpacity={0.4} />
      </g>
    );
  }
  return <polygon points={pointsAttr(outline(o))} fill="currentColor" fillOpacity={o.cls === "ship" ? 0.45 : 0.35} />;
}

export function AerialObbDemo() {
  const [mode, setMode] = useState<Mode>("upright");
  const [sel, setSel] = useState<number | null>(null);
  const objs = OBJECTS;

  const all = useMemo(() => ({ upright: totals(objs, "upright"), oriented: totals(objs, "oriented") }), [objs]);
  const perClass = useMemo(
    () =>
      CLASSES.map((c) => {
        const os = objs.filter((o) => o.cls === c);
        const area = os.reduce((s, o) => s + objectArea(o), 0);
        const bg = (m: Mode) => 1 - area / os.reduce((s, o) => s + boxArea(o, m), 0);
        return { c, n: os.length, up: bg("upright"), ob: bg("oriented") };
      }),
    [objs],
  );
  const cur = all[mode];
  const s = sel === null ? null : objs[sel];

  return (
    <DemoFrame
      title="An aerial tile with oriented labels"
      subtitle="A drawn 640 × 640 aerial tile (made with a fixed seed) with its ground-truth boxes. Switch the box type, and hover or tap a box to read its label."
    >
      <div className="grid gap-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Box type">
            {(["upright", "oriented"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                data-testid={`aerial-mode-${m}`}
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className={`rounded-lg border px-3 py-1.5 text-sm ${mode === m ? "border-accent bg-accent/20 font-semibold" : "border-border bg-soft hover:bg-soft-strong"}`}
              >
                {m === "upright" ? "Upright boxes" : "Oriented boxes"}
              </button>
            ))}
          </div>
          <svg viewBox={`0 0 ${TILE} ${TILE}`} className="h-auto w-full rounded-xl border border-border text-foreground" role="img" aria-label="An aerial tile with a parking lot, roads, planes on an apron, ships at a quay and storage tanks, with their boxes">
            <Scenery />
            {objs.map((o, i) => (
              <ObjectShape key={i} o={o} />
            ))}
            {objs.map((o, i) => {
              const color = CLASS_COLOR[o.cls];
              const active = sel === i;
              const common = {
                fill: color,
                fillOpacity: active ? 0.3 : 0.06,
                stroke: color,
                strokeWidth: active ? 4 : 2.2,
                style: { cursor: "pointer" },
                onMouseEnter: () => setSel(i),
                onClick: () => setSel(i),
                "data-testid": "aerial-box",
              };
              if (mode === "upright") {
                const e = enclosingBox(o.box);
                return <rect key={i} x={r1(e.x1)} y={r1(e.y1)} width={r1(e.x2 - e.x1)} height={r1(e.y2 - e.y1)} {...common} />;
              }
              return <polygon key={i} points={pointsAttr(corners(o.box))} {...common} />;
            })}
          </svg>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-foreground/75">
            {CLASSES.map((c) => (
              <span key={c} className="inline-flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: CLASS_COLOR[c] }} />
                {c}
              </span>
            ))}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-lg border border-border bg-soft p-3 text-sm" data-testid="aerial-bg">
            <div className="text-xs text-foreground/60">All {objs.length} boxes, {mode === "upright" ? "upright" : "oriented"}</div>
            <div className="text-lg font-semibold">{fmt(100 * cur.background)} % background</div>
            <div className="text-foreground/75">
              {Math.round(cur.boxArea).toLocaleString("en-US")} px² of boxes for {Math.round(cur.objectArea).toLocaleString("en-US")} px² of objects
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-foreground/60">
                  <th className="py-1 pr-2 font-medium">Class</th>
                  <th className="py-1 pr-2 font-medium">Count</th>
                  <th className="py-1 pr-2 font-medium">Background, upright</th>
                  <th className="py-1 font-medium">Background, oriented</th>
                </tr>
              </thead>
              <tbody>
                {perClass.map((r) => (
                  <tr key={r.c} className="border-t border-border">
                    <td className="py-1.5 pr-2">
                      <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: CLASS_COLOR[r.c] }} />
                      {r.c}
                    </td>
                    <td className="pr-2 font-mono">{r.n}</td>
                    <td className={`pr-2 font-mono ${mode === "upright" ? "font-semibold" : "text-foreground/70"}`}>{fmt(100 * r.up)} %</td>
                    <td className={`font-mono ${mode === "oriented" ? "font-semibold" : "text-foreground/70"}`}>{fmt(100 * r.ob)} %</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-lg border border-border bg-soft p-3 text-sm" data-testid="aerial-info" aria-live="polite">
            {s ? (
              <>
                <div className="font-semibold">
                  <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: CLASS_COLOR[s.cls] }} />
                  {s.cls} (DOTAv1 class {DOTA_INDEX[s.cls]})
                </div>
                <div className="mt-1 font-mono text-xs break-all">
                  xywhr = ({fmt(s.box.cx)}, {fmt(s.box.cy)}, {fmt(s.box.w)}, {fmt(s.box.h)}, {fmt(s.box.angle, 3)}) · {fmt(toDeg(s.box.angle), 0)}°
                </div>
                <div className="mt-2 text-xs text-foreground/60">
                  {mode === "upright" ? "Upright YOLO label line (the angle is lost)" : "OBB label line (class, 4 corners)"}
                </div>
                <code className="block rounded-md bg-background/60 px-2 py-1.5 font-mono text-xs break-all">
                  {mode === "upright" ? yoloLabelLine(DOTA_INDEX[s.cls], enclosingBox(s.box), TILE, TILE) : obbLabelLine(DOTA_INDEX[s.cls], s.box, TILE, TILE)}
                </code>
              </>
            ) : (
              <span className="text-foreground/70">Hover or tap a box to see its class, its xywhr and its label line.</span>
            )}
          </div>
          <p className="text-xs text-foreground/65">
            A real satellite scene is many tiles like this one. Cutting it into overlapping tiles and merging the boxes works as in{" "}
            <Link className="underline" href="/lessons/small-object-detection#seeing-more-pixels">
              lesson 22
            </Link>
            , with rotated NMS in the merge.
          </p>
        </div>
      </div>
    </DemoFrame>
  );
}
