"use client";

import { useEffect, useMemo, useState } from "react";
import type { MouseEvent as ReactMouseEvent, SVGProps } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import { type Box, boxH, boxW, iou } from "./detection/geometry";
import { Scene, SCENE_H, SCENE_W, type SceneObject } from "./detection/Scene";

/* The image is 768 × 448 pixels. The street scene is drawn scaled up from its 400 × 230 units. */
const W = 768;
const H = 448;
const PAD = 48;
const SX = W / SCENE_W;
const SY = H / SCENE_H;

const STRIDES = [16, 32, 64];
const SCALES = [128, 256, 512];
/** Aspect ratio h / w, as in torchvision. */
const RATIOS = [0.5, 1, 2];
const RATIO_NAME = ["0.5 (wide)", "1 (square)", "2 (tall)"];
const SCALE_COLOR = ["#22d3ee", "#a78bfa", "#f472b6"];
const GREEN = "#34d399";
const AMBER = "#fbbf24";
const RED = "#f87171";
const ANIM_MS = 1400;

type Gt = { name: string; kind: "car" | "person"; box: Box };

const GTS: Gt[] = [
  { name: "car 1", kind: "car", box: { x1: 40, y1: 230, x2: 380, y2: 400 } },
  { name: "person", kind: "person", box: { x1: 420, y1: 170, x2: 510, y2: 350 } },
  { name: "car 2", kind: "car", box: { x1: 560, y1: 250, x2: 740, y2: 346 } },
];

const SCENE_OBJECTS: SceneObject[] = GTS.map((g, i) => ({
  kind: g.kind,
  color: ["#64748b", "#94a3b8", "#7c8aa5"][i],
  box: { x1: g.box.x1 / SX, y1: g.box.y1 / SY, x2: g.box.x2 / SX, y2: g.box.y2 / SY },
}));

type Anchor = {
  /** Index of the anchor at its position, 0 to 8: scale * 3 + ratio. */
  k: number;
  si: number;
  ri: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
  box: Box;
  ious: number[];
  /** Highest IoU with any ground-truth box, and which one. */
  iou: number;
  gt: number;
  inside: boolean;
};

type Label = "pos" | "best" | "neg" | "ign" | "out";

const LABEL_TEXT: Record<Label, string> = {
  pos: "positive",
  best: "positive (best match)",
  neg: "negative",
  ign: "ignored",
  out: "crosses border, ignored",
};
const LABEL_COLOR: Record<Label, string> = { pos: GREEN, best: GREEN, neg: "#94a3b8", ign: AMBER, out: RED };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const f2 = (v: number) => v.toFixed(2);
const f0 = (v: number) => v.toFixed(0);
const center = (b: Box) => ({ x: (b.x1 + b.x2) / 2, y: (b.y1 + b.y2) / 2, w: boxW(b), h: boxH(b) });

function makeAnchors(stride: number) {
  const cols = W / stride;
  const rows = H / stride;
  const anchors: Anchor[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5) * stride;
      const cy = (r + 0.5) * stride;
      for (let si = 0; si < SCALES.length; si++)
        for (let ri = 0; ri < RATIOS.length; ri++) {
          const w = SCALES[si] / Math.sqrt(RATIOS[ri]);
          const h = SCALES[si] * Math.sqrt(RATIOS[ri]);
          const box = { x1: cx - w / 2, y1: cy - h / 2, x2: cx + w / 2, y2: cy + h / 2 };
          const ious = GTS.map((g) => iou(box, g.box));
          let gt = 0;
          ious.forEach((v, i) => {
            if (v > ious[gt]) gt = i;
          });
          anchors.push({
            k: si * 3 + ri,
            si,
            ri,
            cx,
            cy,
            w,
            h,
            box,
            ious,
            iou: ious[gt],
            gt,
            inside: box.x1 >= 0 && box.y1 >= 0 && box.x2 <= W && box.y2 <= H,
          });
        }
    }
  return { cols, rows, anchors };
}

/** Faster R-CNN's training labels for the region proposal network. */
function labelAnchors(anchors: Anchor[], pos: number, neg: number, ignoreBorder: boolean): Label[] {
  const labels: Label[] = anchors.map((a) =>
    ignoreBorder && !a.inside ? "out" : a.iou >= pos ? "pos" : a.iou < neg ? "neg" : "ign",
  );
  // The anchor (or anchors, on a tie) with the highest IoU for each object is positive too.
  GTS.forEach((_, g) => {
    let best = 0;
    anchors.forEach((a, i) => {
      if (labels[i] !== "out" && a.ious[g] > best) best = a.ious[g];
    });
    if (best <= 0) return;
    anchors.forEach((a, i) => {
      if (labels[i] !== "out" && labels[i] !== "pos" && a.ious[g] >= best - 1e-9) labels[i] = "best";
    });
  });
  return labels;
}

function decode(a: Anchor, t: number[]) {
  const cx = a.cx + t[0] * a.w;
  const cy = a.cy + t[1] * a.h;
  const w = a.w * Math.exp(t[2]);
  const h = a.h * Math.exp(t[3]);
  return { x1: cx - w / 2, y1: cy - h / 2, x2: cx + w / 2, y2: cy + h / 2 };
}

function idealOffsets(a: Anchor, g: Box) {
  const c = center(g);
  return [(c.x - a.cx) / a.w, (c.y - a.cy) / a.h, Math.log(c.w / a.w), Math.log(c.h / a.h)];
}

const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);

function Rect({ b, ...rest }: { b: Box } & SVGProps<SVGRectElement>) {
  return <rect x={b.x1} y={b.y1} width={boxW(b)} height={boxH(b)} fill="none" {...rest} />;
}

type Anim = { key: string; from: number[]; to: number[] };

export function AnchorsDemo() {
  const [strideIdx, setStrideIdx] = useState(1);
  const [point, setPoint] = useState({ x: 210, y: 315 });
  const [selK, setSelK] = useState<number | null>(3);
  const [posThr, setPosThr] = useState(0.7);
  const [negThr, setNegThr] = useState(0.3);
  const [showAll, setShowAll] = useState(false);
  const [ignoreBorder, setIgnoreBorder] = useState(false);
  const [deltas, setDeltas] = useState<{ key: string; t: number[] }>({ key: "", t: [0, 0, 0, 0] });
  const [anim, setAnim] = useState<Anim | null>(null);

  const stride = STRIDES[strideIdx];
  const grid = useMemo(() => makeAnchors(stride), [stride]);
  const labels = useMemo(
    () => labelAnchors(grid.anchors, posThr, negThr, ignoreBorder),
    [grid, posThr, negThr, ignoreBorder],
  );

  const col = clamp(Math.floor(point.x / stride), 0, grid.cols - 1);
  const row = clamp(Math.floor(point.y / stride), 0, grid.rows - 1);
  const base = (row * grid.cols + col) * 9;
  const here = grid.anchors.slice(base, base + 9);
  const hereLabels = labels.slice(base, base + 9);

  const counts = { pos: 0, neg: 0, ign: 0, out: 0 };
  labels.forEach((l) => {
    if (l === "pos" || l === "best") counts.pos++;
    else counts[l]++;
  });

  const sel = selK === null ? null : here[selK];
  const selLabel = selK === null ? null : hereLabels[selK];
  const selPositive = selLabel === "pos" || selLabel === "best";
  const key = `${stride}-${col}-${row}-${selK}`;
  const t = deltas.key === key ? deltas.t : [0, 0, 0, 0];
  const gt = sel ? GTS[sel.gt] : null;
  const ideal = sel && gt ? idealOffsets(sel, gt.box) : [0, 0, 0, 0];
  const decoded = sel ? decode(sel, t) : null;
  const decodedIou = decoded && gt ? iou(decoded, gt.box) : 0;

  useEffect(() => {
    if (!anim) return;
    let raf = 0;
    let start = -1;
    const tick = (now: number) => {
      if (start < 0) start = now;
      const p = clamp((now - start) / ANIM_MS, 0, 1);
      const e = ease(p);
      setDeltas({ key: anim.key, t: anim.from.map((f, i) => f + (anim.to[i] - f) * e) });
      if (p < 1) raf = requestAnimationFrame(tick);
      else setAnim(null);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [anim]);

  const setDelta = (i: number, v: number) => {
    setAnim(null);
    setDeltas({ key, t: t.map((old, j) => (j === i ? v : old)) });
  };
  const animateTo = (to: number[]) => setAnim({ key, from: t, to });

  const onClick = (e: ReactMouseEvent<SVGSVGElement>) => {
    const ctm = e.currentTarget.getScreenCTM();
    if (!ctm) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    if (p.x < 0 || p.y < 0 || p.x > W || p.y > H) return;
    setAnim(null);
    setPoint({ x: Math.round(p.x), y: Math.round(p.y) });
  };

  const changeNeg = (v: number) => {
    setNegThr(v);
    if (v > posThr) setPosThr(v);
  };
  const changePos = (v: number) => {
    setPosThr(v);
    if (v < negThr) setNegThr(v);
  };

  const cx = (col + 0.5) * stride;
  const cy = (row + 0.5) * stride;

  return (
    <DemoFrame
      title="Anchor boxes and their training labels"
      subtitle="Click anywhere in the image to pick a position of the feature map. Each position has 9 anchors: 3 sizes (128², 256² and 512² pixels) times 3 shapes. Each anchor gets a label from its best IoU with a ground-truth box."
    >
      <div data-demo="anchors" className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <div className="min-w-0">
          <svg
            viewBox={`${-PAD} ${-PAD} ${W + 2 * PAD} ${H + 2 * PAD}`}
            className="w-full cursor-crosshair select-none rounded-lg bg-inset text-foreground"
            onClick={onClick}
            role="img"
            aria-label="A street scene with two cars and a person, a feature-map grid, and the anchor boxes at the chosen position"
          >
            <rect x={0} y={0} width={W} height={H} fill="currentColor" fillOpacity={0.03} stroke="currentColor" strokeOpacity={0.4} />
            <g transform={`scale(${SX} ${SY})`}>
              <Scene objects={SCENE_OBJECTS} opacity={0.75} />
            </g>

            {/* the feature-map grid: one cell per position, `stride` pixels apart */}
            <g pointerEvents="none" stroke="currentColor" strokeOpacity={0.14}>
              {Array.from({ length: grid.cols + 1 }, (_, i) => (
                <line key={`c${i}`} x1={i * stride} x2={i * stride} y1={0} y2={H} />
              ))}
              {Array.from({ length: grid.rows + 1 }, (_, i) => (
                <line key={`r${i}`} x1={0} x2={W} y1={i * stride} y2={i * stride} />
              ))}
            </g>
            <rect x={col * stride} y={row * stride} width={stride} height={stride} fill={AMBER} fillOpacity={0.35} stroke={AMBER} strokeWidth={2} />

            {GTS.map((g) => (
              <g key={g.name} pointerEvents="none">
                <Rect b={g.box} stroke="currentColor" strokeWidth={3} strokeDasharray="10 6" strokeOpacity={0.85} />
                <text x={g.box.x1 + 4} y={g.box.y2 - 8} fontSize={18} fontWeight={600} fill="currentColor" className="light:stroke-panel light:[paint-order:stroke] light:[stroke-width:4px]">
                  {g.name}
                </text>
              </g>
            ))}

            {showAll && (
              <g pointerEvents="none">
                {grid.anchors.map((a, i) =>
                  labels[i] === "pos" || labels[i] === "best" ? (
                    <Rect key={i} b={a.box} stroke={SCALE_COLOR[a.si]} strokeWidth={1.5} strokeOpacity={0.7} />
                  ) : null,
                )}
              </g>
            )}

            <g pointerEvents="none">
              {here.map((a, k) => {
                const l = hereLabels[k];
                const isSel = k === selK;
                const pos = l === "pos" || l === "best";
                return (
                  <Rect
                    key={k}
                    b={a.box}
                    stroke={SCALE_COLOR[a.si]}
                    strokeWidth={isSel ? 5 : pos ? 3 : 2}
                    strokeOpacity={selK === null || isSel ? 1 : pos ? 0.8 : 0.4}
                    strokeDasharray={pos ? undefined : l === "ign" ? "12 6" : "4 6"}
                  />
                );
              })}
              <circle cx={cx} cy={cy} r={6} fill={AMBER} stroke="#0b1020" strokeWidth={2} />
              {decoded && selPositive && (t.some((v) => v !== 0) || anim) && (
                <Rect b={decoded} stroke={GREEN} strokeWidth={4} fill={GREEN} fillOpacity={0.12} />
              )}
            </g>
          </svg>

          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/70">
            {SCALES.map((s, i) => (
              <span key={s} className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-5 rounded-sm" style={{ background: SCALE_COLOR[i] }} />
                {s}² pixels
              </span>
            ))}
            <span>solid: positive</span>
            <span>long dashes: ignored</span>
            <span>short dashes: negative</span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-5 rounded-sm" style={{ background: GREEN }} />
              decoded box
            </span>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Slider
              label="Stride"
              value={strideIdx}
              min={0}
              max={2}
              step={1}
              onChange={(v) => {
                setAnim(null);
                setStrideIdx(v);
              }}
              format={(v) => `${STRIDES[v]} px`}
            />
            <Slider label="Positive if IoU ≥" value={posThr} min={0.3} max={0.9} step={0.05} onChange={changePos} />
            <Slider label="Negative if IoU less than" value={negThr} min={0.05} max={0.7} step={0.05} onChange={changeNeg} />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => setShowAll(!showAll)} primary={showAll}>
              {showAll ? "Hide" : "Show"} all positive anchors
            </Button>
            <Button onClick={() => setIgnoreBorder(!ignoreBorder)} primary={ignoreBorder}>
              {ignoreBorder ? "✓ " : ""}Ignore anchors that cross the border
            </Button>
          </div>
          <div className="mt-3 rounded-lg bg-inset px-3 py-2 text-sm" data-anchor-counts>
            Feature map {grid.cols} × {grid.rows} = {grid.cols * grid.rows} positions, 9 anchors each:{" "}
            <b className="font-mono">{grid.anchors.length.toLocaleString("en-US")}</b> anchors.{" "}
            <span className="text-emerald-300">{counts.pos} positive</span>,{" "}
            <span className="text-foreground/70">{counts.neg.toLocaleString("en-US")} negative</span>,{" "}
            <span className="text-amber-300">{counts.ign} ignored</span>
            {ignoreBorder && <span className="text-red-300">, {counts.out.toLocaleString("en-US")} cross the border</span>}.
          </div>
        </div>

        <div className="min-w-0 space-y-3">
          <p className="text-sm text-foreground/80">
            Position column {col}, row {row} of the feature map. Its anchors are centred at ({f0(cx)}, {f0(cy)}) in the image.
            Pick an anchor:
          </p>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-soft text-left text-xs text-foreground/60">
                <tr>
                  <th className="px-2 py-1 font-medium">Size</th>
                  <th className="px-2 py-1 font-medium">h / w</th>
                  <th className="hidden px-2 py-1 font-medium sm:table-cell">w × h</th>
                  <th className="px-2 py-1 font-medium">Best IoU</th>
                  <th className="px-2 py-1 font-medium">Label</th>
                </tr>
              </thead>
              <tbody>
                {here.map((a, k) => {
                  const l = hereLabels[k];
                  return (
                    <tr
                      key={k}
                      data-anchor={k}
                      onClick={() => {
                        setAnim(null);
                        setSelK(selK === k ? null : k);
                      }}
                      className={`cursor-pointer border-t border-border ${k === selK ? "bg-accent/20" : "hover:bg-soft-strong"}`}
                    >
                      <td className="px-2 py-0.5 whitespace-nowrap">
                        <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: SCALE_COLOR[a.si] }} />
                        {SCALES[a.si]}²
                      </td>
                      <td className="px-2 py-0.5 whitespace-nowrap">{RATIO_NAME[a.ri]}</td>
                      <td className="hidden px-2 py-0.5 font-mono whitespace-nowrap sm:table-cell">
                        {f0(a.w)} × {f0(a.h)}
                      </td>
                      <td className="px-2 py-0.5 font-mono whitespace-nowrap">
                        {f2(a.iou)} <span className="hidden font-sans text-xs text-foreground/50 sm:inline">{a.iou > 0 ? GTS[a.gt].name : ""}</span>
                      </td>
                      <td className="px-2 py-0.5 text-xs font-medium" style={{ color: LABEL_COLOR[l] }}>
                        {LABEL_TEXT[l]}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {hereLabels.includes("best") && (
            <p className="text-xs text-foreground/60">
              Best match: no anchor reaches the positive threshold for this object, so the anchor with the highest IoU for it
              becomes positive anyway.
            </p>
          )}

          {sel && gt && selPositive && (
            <div className="space-y-2 rounded-lg border border-border bg-soft p-3" data-offsets>
              <p className="text-sm text-foreground/80">
                This anchor is positive for <b>{gt.name}</b>. The network learns four offsets that move it onto the object.
              </p>
              <div className="rounded-lg bg-inset p-2 font-mono text-[12px] leading-5">
                <div>
                  anchor (xa, ya, wa, ha) = ({f0(sel.cx)}, {f0(sel.cy)}, {f0(sel.w)}, {f0(sel.h)})
                </div>
                <div>
                  object (x, y, w, h) = ({f0(center(gt.box).x)}, {f0(center(gt.box).y)}, {f0(center(gt.box).w)},{" "}
                  {f0(center(gt.box).h)})
                </div>
                <div className="mt-1 border-t border-border pt-1">
                  tx = ({f0(center(gt.box).x)} − {f0(sel.cx)}) / {f0(sel.w)} = {f2(ideal[0])}
                </div>
                <div>
                  ty = ({f0(center(gt.box).y)} − {f0(sel.cy)}) / {f0(sel.h)} = {f2(ideal[1])}
                </div>
                <div>
                  tw = ln({f0(center(gt.box).w)} / {f0(sel.w)}) = {f2(ideal[2])}
                </div>
                <div>
                  th = ln({f0(center(gt.box).h)} / {f0(sel.h)}) = {f2(ideal[3])}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                {(["tx", "ty", "tw", "th"] as const).map((name, i) => (
                  <Slider key={name} label={name} value={t[i]} min={-1.5} max={1.5} step={0.01} onChange={(v) => setDelta(i, v)} />
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button primary onClick={() => animateTo(ideal)}>
                  ▶ Apply the ideal offsets
                </Button>
                <Button onClick={() => animateTo([0, 0, 0, 0])}>Back to the anchor</Button>
              </div>
              <p className="text-sm">
                Decoded box IoU with {gt.name}:{" "}
                <span className="font-mono font-semibold text-emerald-300">{f2(decodedIou)}</span>
                <span className="text-foreground/60"> (the anchor alone: {f2(sel.ious[sel.gt])})</span>
              </p>
            </div>
          )}
          {sel && !selPositive && (
            <p className="rounded-lg bg-inset px-3 py-2 text-sm text-foreground/70">
              This anchor&apos;s label is &quot;{LABEL_TEXT[selLabel as Label]}&quot;. Only positive anchors learn box offsets,
              so pick one with a solid outline, or click another position.
            </p>
          )}
          {!sel && <p className="rounded-lg bg-inset px-3 py-2 text-sm text-foreground/70">Click a row to select an anchor.</p>}
        </div>
      </div>
    </DemoFrame>
  );
}
