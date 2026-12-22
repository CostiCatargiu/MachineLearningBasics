"use client";

import { useState, type ReactNode } from "react";
import { DemoFrame, Button } from "./ui";

type Prim =
  | { t: "rect"; x: number; y: number; w: number; h: number; rx?: number; fill: string }
  | { t: "circle"; cx: number; cy: number; r: number; fill: string }
  | { t: "poly"; pts: string; fill: string };

type Region = { id: string; cls: "sky" | "road" | "car" | "person"; name: string; thing: boolean; instColor: string; prims: Prim[] };

const CLASS_COLOR = { sky: "#38bdf8", road: "#a78bfa", car: "#3b82f6", person: "#f472b6" } as const;
const CLASS_NAME = { sky: "sky", road: "road", car: "car", person: "person" } as const;

const car = (dx: number, dy: number, body: string, cabin: string, s = 1): Prim[] => {
  const X = (v: number) => Math.round(dx + v * s);
  const Y = (v: number) => Math.round(dy + v * s);
  return [
    { t: "poly", pts: `${X(35)},${Y(32)} ${X(65)},${Y(0)} ${X(135)},${Y(0)} ${X(155)},${Y(32)}`, fill: cabin },
    { t: "poly", pts: `${X(45)},${Y(30)} ${X(70)},${Y(6)} ${X(100)},${Y(6)} ${X(100)},${Y(30)}`, fill: "#bae6fd" },
    { t: "poly", pts: `${X(106)},${Y(30)} ${X(106)},${Y(6)} ${X(132)},${Y(6)} ${X(146)},${Y(30)}`, fill: "#bae6fd" },
    { t: "rect", x: X(0), y: Y(32), w: Math.round(170 * s), h: Math.round(44 * s), rx: 10, fill: body },
    { t: "circle", cx: X(40), cy: Y(76), r: Math.round(15 * s), fill: "#18181b" },
    { t: "circle", cx: X(135), cy: Y(76), r: Math.round(15 * s), fill: "#18181b" },
  ];
};
const person = (cx: number, top: number, shirt: string, legs: string, s = 1): Prim[] => [
  { t: "rect", x: Math.round(cx - 9 * s), y: Math.round(top + 62 * s), w: Math.round(18 * s), h: Math.round(42 * s), rx: 4, fill: legs },
  { t: "rect", x: Math.round(cx - 12 * s), y: Math.round(top + 20 * s), w: Math.round(24 * s), h: Math.round(46 * s), rx: 8, fill: shirt },
  { t: "circle", cx, cy: Math.round(top + 10 * s), r: Math.round(10 * s), fill: "#f5c7a1" },
];

const REGIONS: Region[] = [
  { id: "sky", cls: "sky", name: "sky", thing: false, instColor: "", prims: [{ t: "rect", x: 0, y: 0, w: 480, h: 140, fill: "url(#seg22-sky)" }] },
  {
    id: "road",
    cls: "road",
    name: "road",
    thing: false,
    instColor: "",
    prims: [
      { t: "rect", x: 0, y: 140, w: 480, h: 160, fill: "#6b7280" },
      { t: "rect", x: 20, y: 276, w: 60, h: 6, fill: "#f8fafc" },
      { t: "rect", x: 140, y: 276, w: 60, h: 6, fill: "#f8fafc" },
      { t: "rect", x: 260, y: 276, w: 60, h: 6, fill: "#f8fafc" },
      { t: "rect", x: 380, y: 276, w: 60, h: 6, fill: "#f8fafc" },
    ],
  },
  { id: "car1", cls: "car", name: "car 1", thing: true, instColor: "#f59e0b", prims: car(60, 150, "#dc2626", "#b91c1c") },
  { id: "car2", cls: "car", name: "car 2", thing: true, instColor: "#3b82f6", prims: car(180, 168, "#2563eb", "#1d4ed8", 1.06) },
  { id: "p1", cls: "person", name: "person 1", thing: true, instColor: "#f472b6", prims: person(384, 138, "#f59e0b", "#1e3a8a") },
  { id: "p2", cls: "person", name: "person 2", thing: true, instColor: "#34d399", prims: person(418, 134, "#10b981", "#374151") },
  { id: "p3", cls: "person", name: "person 3", thing: true, instColor: "#a78bfa", prims: person(440, 150, "#a855f7", "#111827", 1.08) },
];

function primBox(p: Prim): [number, number, number, number] {
  if (p.t === "rect") return [p.x, p.y, p.x + p.w, p.y + p.h];
  if (p.t === "circle") return [p.cx - p.r, p.cy - p.r, p.cx + p.r, p.cy + p.r];
  const xs = p.pts.split(" ").map((q) => q.split(",").map(Number));
  return [Math.min(...xs.map((q) => q[0])), Math.min(...xs.map((q) => q[1])), Math.max(...xs.map((q) => q[0])), Math.max(...xs.map((q) => q[1]))];
}
const BOX: Record<string, [number, number, number, number]> = {};
for (const r of REGIONS.filter((q) => q.thing)) {
  const bs = r.prims.map(primBox);
  BOX[r.id] = [Math.min(...bs.map((b) => b[0])), Math.min(...bs.map((b) => b[1])), Math.max(...bs.map((b) => b[2])), Math.max(...bs.map((b) => b[3]))];
}

type Mode = "original" | "boxes" | "semantic" | "instance" | "panoptic";
const MODES: { id: Mode; label: string; text: string }[] = [
  { id: "original", label: "Original", text: "The photo as the camera sees it." },
  { id: "boxes", label: "Boxes", text: "Detection: one box per object. Boxes overlap and include road and sky pixels." },
  { id: "semantic", label: "Semantic", text: "Every pixel gets a class. The two cars merge into one car region and cannot be counted." },
  { id: "instance", label: "Instance", text: "Every car and person gets its own mask. Road and sky are not labelled." },
  { id: "panoptic", label: "Panoptic", text: "Every pixel gets a class, and car and person pixels also get an object id." },
];

const THINGS = REGIONS.filter((r) => r.thing);
const STUFF = REGIONS.filter((r) => !r.thing).length;
const CLASSES = [...new Set(REGIONS.map((r) => r.cls))];

function fillFor(r: Region, p: Prim, mode: Mode): { fill: string; opacity?: number } {
  if (mode === "original" || mode === "boxes") return { fill: p.fill, opacity: mode === "boxes" ? 0.75 : 1 };
  if (mode === "semantic") return { fill: CLASS_COLOR[r.cls] };
  if (mode === "instance") return r.thing ? { fill: r.instColor } : { fill: "currentColor", opacity: 0.06 };
  return { fill: r.thing ? r.instColor : CLASS_COLOR[r.cls] };
}

function Shape({ p, fill, opacity }: { p: Prim; fill: string; opacity?: number }) {
  if (p.t === "rect") return <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={p.rx} fill={fill} fillOpacity={opacity} />;
  if (p.t === "circle") return <circle cx={p.cx} cy={p.cy} r={p.r} fill={fill} fillOpacity={opacity} />;
  return <polygon points={p.pts} fill={fill} fillOpacity={opacity} />;
}

function Swatch({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="inline-block h-3 w-3 rounded-sm" style={{ background: color }} />
      {children}
    </span>
  );
}

/** One street scene shown as a photo, as boxes, and as semantic, instance and panoptic segmentation. */
export function SegmentationTypesDemo() {
  const [mode, setMode] = useState<Mode>("semantic");
  const [hover, setHover] = useState<string | null>(null);
  const hr = REGIONS.find((r) => r.id === hover) ?? null;

  let info = "Hover or tap the picture to read the label of a region.";
  if (hr) {
    if (mode === "original" || mode === "boxes") info = `This is ${hr.name}.`;
    else if (mode === "semantic") info = `class: ${CLASS_NAME[hr.cls]}${hr.thing ? " (the label does not say which one)" : ""}`;
    else if (mode === "instance") info = hr.thing ? `object ${THINGS.indexOf(hr) + 1}: ${hr.name}` : `${hr.name}: no label, it is not a countable object`;
    else info = hr.thing ? `class: ${CLASS_NAME[hr.cls]}, object id ${THINGS.indexOf(hr) + 1}` : `class: ${CLASS_NAME[hr.cls]} (stuff, no object id)`;
  }

  return (
    <DemoFrame title="Four ways to describe one scene" subtitle="Switch the view, then hover a region to see what label each pixel gets.">
      <div className="mb-3 flex flex-wrap gap-2">
        {MODES.map((m) => (
          <Button key={m.id} onClick={() => setMode(m.id)} primary={mode === m.id}>
            {m.label}
          </Button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <svg viewBox="0 0 480 300" className="h-auto w-full rounded-lg border border-border text-foreground" role="img" aria-label="A street scene with sky, road, two overlapping cars and three people, drawn in the selected view." onPointerLeave={() => setHover(null)}>
          <defs>
            <linearGradient id="seg22-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7dd3fc" />
              <stop offset="1" stopColor="#e0f2fe" />
            </linearGradient>
          </defs>
          {REGIONS.map((r) => (
            <g key={r.id} onPointerEnter={() => setHover(r.id)} onPointerDown={() => setHover(r.id)} style={{ cursor: "pointer" }}>
              {r.prims.map((p, i) => {
                const f = fillFor(r, p, mode);
                return <Shape key={i} p={p} fill={f.fill} opacity={f.opacity} />;
              })}
            </g>
          ))}
          {hr && mode !== "boxes" && (mode !== "instance" || hr.thing) && (
            <g pointerEvents="none" fill="none" stroke="currentColor" strokeWidth={3} strokeDasharray="5 4">
              {mode === "semantic"
                ? REGIONS.filter((r) => r.cls === hr.cls).flatMap((r) => r.prims.map((p, i) => <Shape key={`${r.id}${i}`} p={p} fill="none" />))
                : hr.prims.map((p, i) => <Shape key={i} p={p} fill="none" />)}
            </g>
          )}
          {mode === "boxes" &&
            THINGS.map((r) => {
              const [x0, y0, x1, y1] = BOX[r.id];
              const on = hover === r.id;
              return (
                <g key={`b${r.id}`} pointerEvents="none">
                  <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="none" stroke={r.instColor} strokeWidth={on ? 4 : 2.5} />
                  <rect x={x0} y={y0 - 18} width={r.name.length * 8 + 8} height={18} className="fill-background" fillOpacity={0.85} />
                  <text x={x0 + 4} y={y0 - 5} fontSize={13} fontWeight={600} fill="currentColor">
                    {r.name}
                  </text>
                </g>
              );
            })}
        </svg>

        <div className="space-y-3 text-sm">
          <p className="text-foreground/85">{MODES.find((m) => m.id === mode)!.text}</p>
          <p className="min-h-[2.5rem] rounded-lg border border-border bg-soft px-3 py-2 font-mono text-xs" aria-live="polite">
            {info}
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/80">
            {mode === "semantic" && CLASSES.map((c) => <Swatch key={c} color={CLASS_COLOR[c]}>{CLASS_NAME[c]}</Swatch>)}
            {(mode === "instance" || mode === "boxes") && THINGS.map((r) => <Swatch key={r.id} color={r.instColor}>{r.name}</Swatch>)}
            {mode === "panoptic" && (
              <>
                <Swatch color={CLASS_COLOR.sky}>sky (stuff)</Swatch>
                <Swatch color={CLASS_COLOR.road}>road (stuff)</Swatch>
                {THINGS.map((r) => <Swatch key={r.id} color={r.instColor}>{r.name}</Swatch>)}
              </>
            )}
          </div>
          <p className="border-t border-border pt-2 text-xs text-foreground/70">
            semantic: {CLASSES.length} classes · instance: {THINGS.length} objects · panoptic: {STUFF} stuff classes plus {THINGS.length} objects
          </p>
        </div>
      </div>
    </DemoFrame>
  );
}
