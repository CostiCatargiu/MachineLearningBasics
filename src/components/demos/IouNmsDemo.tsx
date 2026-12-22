"use client";

import { useEffect, useId, useMemo, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { DemoFrame, Slider, Button, seeded } from "./ui";
import { type Box, area, boxH, boxW, intersection, iou, jitter, nmsRounds } from "./detection/geometry";
import { Scene, SCENE_H, SCENE_W, type SceneObject } from "./detection/Scene";

type Tab = "iou" | "nms";

const PINK = "#f472b6";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const GREEN = "#34d399";
const RED = "#f87171";
const VIOLET = "#7c5cff";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const f2 = (v: number) => v.toFixed(2);

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-md px-3 py-1 text-sm ${active ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ IoU */

const CW = 400;
const CH = 250;
const ML = 30;
const MT = 20;
const MIN_SIZE = 16;

type Which = "gt" | "pred";
type Handle = "move" | "nw" | "ne" | "sw" | "se";
type Drag = { which: Which; handle: Handle; px: number; py: number; start: Box };

const START: Record<Which, Box> = {
  gt: { x1: 110, y1: 60, x2: 250, y2: 170 },
  pred: { x1: 160, y1: 95, x2: 300, y2: 205 },
};

const PRESETS: { label: string; boxes: Record<Which, Box> }[] = [
  { label: "Start", boxes: START },
  { label: "Identical", boxes: { gt: START.gt, pred: START.gt } },
  { label: "Inside", boxes: { gt: START.gt, pred: { x1: 145, y1: 88, x2: 215, y2: 143 } } },
  { label: "Touching", boxes: { gt: START.gt, pred: { x1: 250, y1: 60, x2: 360, y2: 170 } } },
];

type Format = "corners" | "xywh" | "cxcywh";

const FORMATS: { id: Format; label: string; name: string }[] = [
  { id: "corners", label: "Corners", name: "(x1, y1, x2, y2)" },
  { id: "xywh", label: "Corner + size", name: "(x, y, w, h)" },
  { id: "cxcywh", label: "Center + size", name: "(cx, cy, w, h)" },
];

function formatBox(b: Box, f: Format) {
  const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
  const values =
    f === "corners"
      ? [b.x1, b.y1, b.x2, b.y2]
      : f === "xywh"
        ? [b.x1, b.y1, boxW(b), boxH(b)]
        : [(b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2, boxW(b), boxH(b)];
  return `(${values.map(fmt).join(", ")})`;
}

function moveBox(d: Drag, dx: number, dy: number): Box {
  const s = d.start;
  if (d.handle === "move") {
    const ox = clamp(dx, -s.x1, CW - s.x2);
    const oy = clamp(dy, -s.y1, CH - s.y2);
    return { x1: s.x1 + ox, y1: s.y1 + oy, x2: s.x2 + ox, y2: s.y2 + oy };
  }
  const b = { ...s };
  if (d.handle === "nw" || d.handle === "sw") b.x1 = clamp(s.x1 + dx, 0, s.x2 - MIN_SIZE);
  if (d.handle === "ne" || d.handle === "se") b.x2 = clamp(s.x2 + dx, s.x1 + MIN_SIZE, CW);
  if (d.handle === "nw" || d.handle === "ne") b.y1 = clamp(s.y1 + dy, 0, s.y2 - MIN_SIZE);
  if (d.handle === "sw" || d.handle === "se") b.y2 = clamp(s.y2 + dy, s.y1 + MIN_SIZE, CH);
  return b;
}

function IouPanel({ initialThreshold }: { initialThreshold: number }) {
  const [boxes, setBoxes] = useState<Record<Which, Box>>(START);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [thr, setThr] = useState(initialThreshold);
  const [format, setFormat] = useState<Format>("corners");
  const maskId = `iou-mask-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const { gt, pred } = boxes;
  const inter = intersection(gt, pred);
  const aGt = area(gt);
  const aPred = area(pred);
  const aInter = inter ? area(inter) : 0;
  const aUnion = aGt + aPred - aInter;
  const value = iou(gt, pred);
  const match = value >= thr;

  const toCanvas = (e: ReactPointerEvent<SVGSVGElement>) => {
    const ctm = e.currentTarget.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return { x: p.x - ML, y: p.y - MT };
  };

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const el = e.target as Element;
    const which = el.getAttribute("data-box") as Which | null;
    const handle = el.getAttribute("data-handle") as Handle | null;
    if (!which || !handle) return;
    const p = toCanvas(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ which, handle, px: p.x, py: p.y, start: boxes[which] });
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!drag) return;
    const p = toCanvas(e);
    const b = moveBox(drag, Math.round(p.x - drag.px), Math.round(p.y - drag.py));
    setBoxes((all) => ({ ...all, [drag.which]: b }));
  };

  const endDrag = () => setDrag(null);

  const drawBox = (which: Which) => {
    const b = boxes[which];
    const color = which === "gt" ? CYAN : PINK;
    const label = which === "gt" ? "ground truth" : "prediction";
    const tagW = which === "gt" ? 76 : 66;
    const tagAbove = b.y1 >= 16;
    return (
      <g key={which}>
        <rect
          data-box={which}
          data-handle="move"
          x={b.x1}
          y={b.y1}
          width={boxW(b)}
          height={boxH(b)}
          fill={color}
          fillOpacity={0.1}
          stroke={color}
          strokeWidth={2.5}
          strokeDasharray={which === "pred" ? "8 4" : undefined}
          className={drag?.which === which && drag.handle === "move" ? "cursor-grabbing" : "cursor-grab"}
        />
        <g pointerEvents="none">
          <rect x={b.x1} y={tagAbove ? b.y1 - 15 : b.y1} width={tagW} height={15} rx={3} fill={color} />
          <text x={b.x1 + 4} y={tagAbove ? b.y1 - 4 : b.y1 + 11} fontSize={10.5} fontWeight={600} fill="#0b1020">
            {label}
          </text>
        </g>
      </g>
    );
  };

  const drawHandles = (which: Which) => {
    const b = boxes[which];
    const color = which === "gt" ? CYAN : PINK;
    const corners: [Handle, number, number][] = [
      ["nw", b.x1, b.y1],
      ["ne", b.x2, b.y1],
      ["sw", b.x1, b.y2],
      ["se", b.x2, b.y2],
    ];
    return corners.map(([h, x, y]) => (
      <g key={`${which}-${h}`} className={h === "nw" || h === "se" ? "cursor-nwse-resize" : "cursor-nesw-resize"}>
        <rect x={x - 5} y={y - 5} width={10} height={10} rx={2} fill={color} stroke="white" strokeWidth={1.5} pointerEvents="none" />
        <circle data-box={which} data-handle={h} cx={x} cy={y} r={13} fill="transparent" />
      </g>
    ));
  };

  return (
    <div>
      <div className="grid gap-5 md:grid-cols-[3fr_2fr]">
        <div>
          <svg
            viewBox={`0 0 ${CW + ML + 10} ${CH + MT + 10}`}
            className="w-full touch-none select-none rounded-lg bg-inset text-foreground"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onContextMenu={(e) => e.preventDefault()}
            role="img"
            aria-label="Two boxes, a prediction and a ground truth, with their intersection shaded"
          >
            <defs>
              <mask id={maskId} maskUnits="userSpaceOnUse" x={-20} y={-20} width={CW + 40} height={CH + 40}>
                <rect x={-20} y={-20} width={CW + 40} height={CH + 40} fill="black" />
                {[gt, pred].map((b, i) => (
                  <rect key={`s${i}`} x={b.x1} y={b.y1} width={boxW(b)} height={boxH(b)} fill="none" stroke="white" strokeWidth={9} />
                ))}
                {[gt, pred].map((b, i) => (
                  <rect key={`f${i}`} x={b.x1} y={b.y1} width={boxW(b)} height={boxH(b)} fill="black" />
                ))}
              </mask>
            </defs>
            <g transform={`translate(${ML} ${MT})`}>
              {Array.from({ length: CW / 25 + 1 }, (_, i) => (
                <g key={`x${i}`}>
                  <line x1={i * 25} x2={i * 25} y1={0} y2={CH} stroke="currentColor" strokeOpacity={i % 4 === 0 ? 0.14 : 0.05} />
                  {i % 4 === 0 && (
                    <text x={i * 25} y={-6} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.55}>
                      {i * 25}
                    </text>
                  )}
                </g>
              ))}
              {Array.from({ length: CH / 25 + 1 }, (_, i) => (
                <g key={`y${i}`}>
                  <line x1={0} x2={CW} y1={i * 25} y2={i * 25} stroke="currentColor" strokeOpacity={i % 4 === 0 ? 0.14 : 0.05} />
                  {i % 4 === 0 && (
                    <text x={-5} y={i * 25 + 3} textAnchor="end" fontSize={10} fill="currentColor" fillOpacity={0.55}>
                      {i * 25}
                    </text>
                  )}
                </g>
              ))}

              <rect x={-20} y={-20} width={CW + 40} height={CH + 40} fill={AMBER} mask={`url(#${maskId})`} pointerEvents="none" />
              {drawBox("gt")}
              {drawBox("pred")}
              {inter && (
                <rect
                  x={inter.x1}
                  y={inter.y1}
                  width={boxW(inter)}
                  height={boxH(inter)}
                  fill={VIOLET}
                  fillOpacity={0.55}
                  pointerEvents="none"
                />
              )}
              {drawHandles("gt")}
              {drawHandles("pred")}
            </g>
          </svg>
          <p className="mt-1.5 text-xs text-foreground/50">
            Drag a box to move it. Drag a corner to resize it. Coordinates are in pixels, with y pointing down.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Button key={p.label} onClick={() => setBoxes(p.boxes)}>
                {p.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="space-y-1 text-sm">
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-foreground/60">Box format:</span>
              {FORMATS.map((f) => (
                <TabButton key={f.id} active={format === f.id} onClick={() => setFormat(f.id)}>
                  {f.label}
                </TabButton>
              ))}
            </div>
            <div className="font-mono text-xs text-foreground/60">{FORMATS.find((f) => f.id === format)?.name}</div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-sm" style={{ background: CYAN }} />
              Ground truth B = {formatBox(gt, format)}
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-sm" style={{ background: PINK }} />
              Prediction A = {formatBox(pred, format)}
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-sm" style={{ background: VIOLET }} />
              Intersection (shaded)
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-sm" style={{ background: AMBER }} />
              Union (outlined)
            </div>
          </div>
          <div className="rounded-lg bg-inset p-3 font-mono text-[13px] leading-6">
            <div>
              area A = {boxW(pred)} × {boxH(pred)} = {aPred}
            </div>
            <div>
              area B = {boxW(gt)} × {boxH(gt)} = {aGt}
            </div>
            <div>
              inter = {inter ? `${boxW(inter)} × ${boxH(inter)} = ` : ""}
              <span className="text-violet-300">{aInter}</span>
            </div>
            <div>
              union = {aPred} + {aGt} − {aInter}
            </div>
            <div className="pl-[6ch]">
              = <span className="text-amber-300">{aUnion}</span>
            </div>
            <div className="mt-1 border-t border-border pt-1">
              IoU = inter / union
            </div>
            <div className="pl-[4ch]">
              = {aInter} / {aUnion} = <span className="text-lg font-bold text-accent-2">{f2(value)}</span>
            </div>
          </div>
          <Slider label="Match threshold" value={thr} min={0.3} max={0.9} step={0.05} onChange={setThr} />
          <div
            className={`rounded-lg px-3 py-2 text-sm font-medium ${
              match ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/10 text-red-300"
            }`}
          >
            {match
              ? `Match: IoU ${f2(value)} ≥ ${f2(thr)}, the prediction counts as a correct detection.`
              : `No match: IoU ${f2(value)} is below ${f2(thr)}, the prediction counts as a miss.`}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ NMS */

const NMS_OBJECTS: SceneObject[] = [
  { kind: "car", box: { x1: 112, y1: 104, x2: 232, y2: 166 }, color: CYAN },
  { kind: "car", box: { x1: 262, y1: 112, x2: 382, y2: 178 }, color: PINK },
  { kind: "car", box: { x1: 24, y1: 128, x2: 174, y2: 206 }, color: VIOLET },
];

type Candidate = { box: Box; score: number };

// Four noisy detections per car, plus one box that wrongly covers two cars. Sorted by score, so index + 1 is the rank.
function makeCandidates(): Candidate[] {
  const rand = seeded(1);
  const list: Candidate[] = [];
  for (const o of NMS_OBJECTS) {
    for (let k = 0; k < 4; k++) {
      const box = jitter(o.box, rand, k === 0 ? 0.04 : 0.13);
      const top = 0.82 + rand() * 0.15;
      const score = k === 0 ? top : 0.35 + rand() * 0.42;
      list.push({ box, score: Math.round(score * 100) / 100 });
    }
  }
  list.push({ box: { x1: 26, y1: 100, x2: 234, y2: 207 }, score: 0.62 });
  return list.sort((a, b) => b.score - a.score);
}

type NmsExample = {
  label: string;
  intro: string;
  candidates: Candidate[];
  /** Name of box i (the list is sorted by score). */
  name: (i: number) => string;
  objects?: SceneObject[];
  /** Plain shapes under the boxes, when there is no street scene. */
  blobs?: Box[];
  offset: { x: number; y: number };
};

const LETTERS = "ABCDEF";

const NMS_EXAMPLES: NmsExample[] = [
  {
    label: "Street: 13 boxes",
    intro: "13 candidate boxes around three cars, sorted by score. One box wrongly covers two cars.",
    candidates: makeCandidates(),
    name: (i) => String(i + 1),
    objects: NMS_OBJECTS,
    offset: { x: 0, y: 0 },
  },
  {
    label: "Worked example: 6 boxes",
    intro: "The 6 boxes A to F of the worked example in the lesson, sorted by score. There are three objects.",
    candidates: [
      { box: { x1: 10, y1: 10, x2: 110, y2: 110 }, score: 0.95 },
      { box: { x1: 20, y1: 15, x2: 120, y2: 115 }, score: 0.9 },
      { box: { x1: 200, y1: 40, x2: 280, y2: 140 }, score: 0.85 },
      { box: { x1: 60, y1: 60, x2: 160, y2: 160 }, score: 0.8 },
      { box: { x1: 205, y1: 50, x2: 290, y2: 150 }, score: 0.7 },
      { box: { x1: 70, y1: 65, x2: 165, y2: 170 }, score: 0.6 },
    ],
    name: (i) => LETTERS[i],
    blobs: [
      { x1: 14, y1: 12, x2: 112, y2: 110 },
      { x1: 64, y1: 62, x2: 162, y2: 164 },
      { x1: 202, y1: 44, x2: 284, y2: 144 },
    ],
    offset: { x: 55, y: 30 },
  },
];

type Status = "candidate" | "current" | "kept" | "doomed" | "removed";

const STATUS_COLOR: Record<Status, string> = {
  candidate: AMBER,
  current: GREEN,
  kept: GREEN,
  doomed: RED,
  removed: RED,
};

function NmsPanel({ initialThreshold, initialExample }: { initialThreshold: number; initialExample: number }) {
  const [thr, setThr] = useState(initialThreshold);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [exIdx, setExIdx] = useState(initialExample);

  const ex = NMS_EXAMPLES[exIdx];
  const rounds = useMemo(
    () =>
      nmsRounds(
        NMS_EXAMPLES[exIdx].candidates.map((c) => c.box),
        NMS_EXAMPLES[exIdx].candidates.map((c) => c.score),
        thr,
      ),
    [exIdx, thr],
  );
  const total = rounds.length * 2;
  const s = Math.min(step, total);
  const done = s >= total;

  const running = playing && step < total;
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => setStep((v) => v + 1), 1000);
    return () => clearTimeout(id);
  }, [running, step]);

  const n = ex.candidates.length;
  const name = ex.name;
  const status: Status[] = Array.from({ length: n }, () => "candidate");
  const iouNow: (number | null)[] = Array.from({ length: n }, () => null);
  const cr = s === 0 ? -1 : Math.floor((s - 1) / 2);
  const phase: "compare" | "removed" = s > 0 && (s - 1) % 2 === 0 ? "compare" : "removed";
  rounds.forEach((r, k) => {
    if (s < 2 * k + 1) return;
    status[r.keep] = k === cr && !done ? "current" : "kept";
    for (const idx of r.removed) status[idx] = s >= 2 * k + 2 ? "removed" : "doomed";
    if (k === cr) for (const o of r.ious) iouNow[o.idx] = o.iou;
  });
  const keptCount = status.filter((v) => v === "kept" || v === "current").length;
  const removedCount = status.filter((v) => v === "removed").length;
  const cur = cr >= 0 ? rounds[cr] : null;

  let caption: string;
  if (s === 0) caption = `${ex.intro} Press Step to run non-maximum suppression one move at a time.`;
  else if (done) caption = `Done: ${keptCount} of ${n} boxes kept, ${n - keptCount} removed, in ${rounds.length} rounds. Try another threshold.`;
  else if (cur && phase === "compare") {
    const left = cur.ious.length;
    caption =
      `Round ${cr + 1}. Box ${name(cur.keep)} (score ${f2(ex.candidates[cur.keep].score)}) has the highest score left: keep it. ` +
      (left === 0
        ? "No boxes are left to compare."
        : `Compare it with the ${left} box${left === 1 ? "" : "es"} still left: ${cur.removed.length} overlap${cur.removed.length === 1 ? "s" : ""} it with IoU above ${f2(thr)}.`);
  } else if (cur) {
    caption =
      cur.removed.length === 0
        ? `Round ${cr + 1}. No box overlaps box ${name(cur.keep)} with IoU above ${f2(thr)}, so nothing is removed.`
        : `Round ${cr + 1}. Removed ${cur.removed.map(name).join(", ")}: ${cur.removed.length === 1 ? "it overlaps" : "they overlap"} box ${name(cur.keep)} too much. Repeat with the boxes left.`;
  } else caption = "";

  const changeThr = (v: number) => {
    setThr(v);
    if (!done) {
      setStep(0);
      setPlaying(false);
    } else setStep(Number.MAX_SAFE_INTEGER);
  };
  const changeExample = (i: number) => {
    setExIdx(i);
    setStep(0);
    setPlaying(false);
    setHover(null);
  };

  // Draw removed boxes first, the current box last, so it stays on top.
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => {
    const rank: Record<Status, number> = { removed: 0, candidate: 1, doomed: 2, kept: 3, current: 4 };
    return rank[status[a]] - rank[status[b]] || b - a;
  });

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-foreground/60">Example:</span>
        {NMS_EXAMPLES.map((e, i) => (
          <TabButton key={e.label} active={exIdx === i} onClick={() => changeExample(i)}>
            {e.label}
          </TabButton>
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-[3fr_2fr]">
        <div>
          <svg
            viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
            className="w-full select-none rounded-lg bg-inset text-foreground"
            role="img"
            aria-label={ex.objects ? "A street scene with three cars and overlapping candidate boxes" : "Six overlapping candidate boxes around three objects"}
          >
            {ex.objects && <Scene objects={ex.objects} opacity={0.85} />}
            <g transform={`translate(${ex.offset.x} ${ex.offset.y})`}>
            {ex.blobs?.map((b, i) => (
              <rect key={`blob${i}`} x={b.x1} y={b.y1} width={boxW(b)} height={boxH(b)} rx={18} fill="currentColor" fillOpacity={0.1} />
            ))}
            {order.map((i) => {
              const b = ex.candidates[i].box;
              const st = status[i];
              const color = STATUS_COLOR[st];
              const hot = hover === i;
              return (
                <g
                  key={i}
                  style={{ opacity: st === "removed" ? (hot ? 0.6 : 0.18) : 1, transition: "opacity 450ms" }}
                  pointerEvents="none"
                >
                  <rect
                    x={b.x1}
                    y={b.y1}
                    width={boxW(b)}
                    height={boxH(b)}
                    fill={st === "current" || hot ? color : "none"}
                    fillOpacity={0.12}
                    stroke={color}
                    strokeWidth={hot ? 3.5 : st === "current" ? 3.5 : st === "candidate" ? 1.5 : 2.5}
                    strokeDasharray={st === "candidate" || st === "doomed" ? "6 4" : undefined}
                  />
                  {(st === "removed" || st === "doomed") && (
                    <line x1={b.x1} y1={b.y1} x2={b.x2} y2={b.y2} stroke={RED} strokeWidth={2} strokeOpacity={0.8} />
                  )}
                  {(st === "current" || st === "kept" || st === "doomed" || hot) && (
                    <g>
                      <rect x={b.x1} y={b.y1} width={name(i).length >= 2 ? 17 : 12} height={12} fill={color} />
                      <text x={b.x1 + 2.5} y={b.y1 + 9.5} fontSize={9.5} fontWeight={700} fill="#0b1020">
                        {name(i)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
            </g>
          </svg>
          <div className="mt-2 min-h-[3.5rem] rounded-lg bg-inset px-3 py-2 text-sm text-foreground/80">{caption}</div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button primary onClick={() => (done ? (setStep(0), setPlaying(true)) : setPlaying(!running))}>
              {running ? "❚❚ Pause" : done ? "↺ Replay" : "▶ Play"}
            </Button>
            <Button onClick={() => setStep((v) => Math.min(total, v + 1))} disabled={running || done}>
              Step
            </Button>
            <Button onClick={() => (setPlaying(false), setStep(Number.MAX_SAFE_INTEGER))}>Show result</Button>
            <Button onClick={() => (setPlaying(false), setStep(0))}>Reset</Button>
            <span className="text-sm text-foreground/60" data-nms-step>
              Step {s} of {total}
            </span>
          </div>
          <div className="mt-3">
            <Slider label="IoU threshold for removing a box" value={thr} min={0.3} max={0.9} step={0.05} onChange={changeThr} />
          </div>
        </div>

        <div>
          <div className="mb-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-foreground/60">
            <span>
              <span className="text-emerald-300">■</span> kept {keptCount}
            </span>
            <span>
              <span className="text-red-300">■</span> removed {removedCount}
            </span>
            <span>
              <span className="text-amber-300">■</span> waiting {n - keptCount - removedCount}
            </span>
          </div>
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-soft text-left text-xs text-foreground/60">
                <tr>
                  <th className="px-2 py-1 font-medium">Box</th>
                  <th className="px-2 py-1 font-medium">Score</th>
                  <th className="px-2 py-1 font-medium">IoU</th>
                  <th className="px-2 py-1 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {ex.candidates.map((c, i) => {
                  const st = status[i];
                  const v = iouNow[i];
                  const label =
                    st === "current"
                      ? "keep, compare"
                      : st === "kept"
                        ? "kept"
                        : st === "doomed"
                          ? `> ${f2(thr)}, remove`
                          : st === "removed"
                            ? "removed"
                            : "waiting";
                  const tone =
                    st === "current" || st === "kept"
                      ? "text-emerald-300"
                      : st === "doomed"
                        ? "text-red-300"
                        : st === "removed"
                          ? "text-foreground/35 line-through"
                          : "text-foreground/70";
                  return (
                    <tr
                      key={i}
                      onMouseEnter={() => setHover(i)}
                      onMouseLeave={() => setHover(null)}
                      className={`border-t border-border ${hover === i ? "bg-soft-strong" : st === "current" ? "bg-emerald-500/10" : ""}`}
                    >
                      <td className="px-2 py-0.5">{name(i)}</td>
                      <td className="px-2 py-0.5">{f2(c.score)}</td>
                      <td className="px-2 py-0.5">{v === null ? "" : f2(v)}</td>
                      <td className={`px-2 py-0.5 font-sans text-xs ${tone}`}>{label}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-1.5 text-xs text-foreground/50">
            IoU is measured against the box being kept in the current round. Hover a row to find its box.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ demo */

export function IouNmsDemo({
  initialTab = "iou",
  matchThreshold = 0.5,
  nmsThreshold = 0.5,
  nmsExample = "street",
}: {
  initialTab?: Tab;
  matchThreshold?: number;
  nmsThreshold?: number;
  /** Which NMS example to show first: the street scene or the 6-box worked example. */
  nmsExample?: "street" | "worked";
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  return (
    <DemoFrame
      title="IoU and non-maximum suppression"
      subtitle="IoU measures how much two boxes overlap. Non-maximum suppression uses it to remove duplicate detections of the same object."
    >
      <div data-demo="iou-nms">
        <div className="mb-4 flex flex-wrap gap-2">
          <TabButton active={tab === "iou"} onClick={() => setTab("iou")}>
            1. Intersection over union
          </TabButton>
          <TabButton active={tab === "nms"} onClick={() => setTab("nms")}>
            2. Non-maximum suppression
          </TabButton>
        </div>
        <div className={tab === "iou" ? "" : "hidden"}>
          <IouPanel initialThreshold={clamp(matchThreshold, 0.3, 0.9)} />
        </div>
        <div className={tab === "nms" ? "" : "hidden"}>
          <NmsPanel initialThreshold={clamp(nmsThreshold, 0.3, 0.9)} initialExample={nmsExample === "worked" ? 1 : 0} />
        </div>
      </div>
    </DemoFrame>
  );
}
