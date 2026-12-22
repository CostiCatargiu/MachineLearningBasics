"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { DemoFrame } from "./ui";
import { Choice, ChoiceRow } from "./toolbox/Choice";

const BASE_W = 640;
const BASE_H = 480;
const SIZES: [number, number][] = [
  [640, 480],
  [1280, 720],
  [1920, 1080],
];
const CLASSES = [
  { name: "car", color: "#f59e0b" },
  { name: "person", color: "#22d3ee" },
  { name: "dog", color: "#f472b6" },
];

/** A box with its top-left corner, width and height as shares of the image (0 to 1). */
type Box = { cls: number; x: number; y: number; w: number; h: number };
/** A box in pixels. */
type R = { x: number; y: number; w: number; h: number };

const START: Box[] = [
  { cls: 0, x: 316 / BASE_W, y: 256 / BASE_H, w: 228 / BASE_W, h: 152 / BASE_H },
  { cls: 1, x: 130 / BASE_W, y: 180 / BASE_H, w: 42 / BASE_W, h: 164 / BASE_H },
  { cls: 2, x: 192 / BASE_W, y: 288 / BASE_H, w: 90 / BASE_W, h: 60 / BASE_H },
];

type Mistake = "none" | "noNorm" | "swap" | "corners" | "centre";
const MISTAKES: { id: Mistake; label: string }[] = [
  { id: "none", label: "None" },
  { id: "noNorm", label: "Forgot to normalise" },
  { id: "swap", label: "Swapped width and height" },
  { id: "corners", label: "Used corners as width and height" },
  { id: "centre", label: "Centre read as top-left" },
];
const MISTAKE_NOTE: Record<Mistake, string> = {
  none: "Pick a mistake to see how a tool would read the file.",
  noNorm: "The YOLO file holds pixel values. A tool multiplies them by the image size again, so the box lands far outside the image.",
  swap: "The YOLO file has height before width. The centre is right but the shape is wrong.",
  corners: "The COCO bbox holds the two corners [x1, y1, x2, y2]. A tool reads x2 and y2 as width and height, so the box grows down and to the right.",
  centre: "The file is right, but the reading script takes x_center and y_center as the top-left corner. The box slides by half its size.",
};

const toPx = (b: Box, W: number, H: number): R => ({ x: b.x * W, y: b.y * H, w: b.w * W, h: b.h * H });
const num = (v: number) => String(Number(v.toFixed(2)));
const f6 = (v: number) => v.toFixed(6);
const big = (v: number) => Math.round(v).toLocaleString("en-US");

function iouOf(a: R, b: R) {
  const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const inter = ix * iy;
  const union = a.w * a.h + b.w * b.h - inter;
  return { inter, union, iou: union > 0 ? inter / union : 0 };
}

/** The box a tool reads from a file written with the mistake. */
function misread(m: Mistake, b: Box, W: number, H: number): R {
  const a = toPx(b, W, H);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  if (m === "noNorm") {
    const pcx = cx * W;
    const pcy = cy * H;
    return { x: (pcx - a.w / 2) * W, y: (pcy - a.h / 2) * H, w: a.w * W, h: a.h * H };
  }
  if (m === "swap") {
    const w = b.h * W;
    const h = b.w * H;
    return { x: cx * W - w / 2, y: cy * H - h / 2, w, h };
  }
  if (m === "corners") return { x: a.x, y: a.y, w: a.x + a.w, h: a.y + a.h };
  if (m === "centre") return { x: cx * W, y: cy * H, w: a.w, h: a.h };
  return a;
}

/** The line written to the file with the mistake. */
function writtenLine(m: Mistake, b: Box, W: number, H: number) {
  const a = toPx(b, W, H);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  if (m === "noNorm") return `${b.cls} ${num(cx * W)} ${num(cy * H)} ${num(a.w)} ${num(a.h)}`;
  if (m === "swap") return `${b.cls} ${f6(cx)} ${f6(cy)} ${f6(b.h)} ${f6(b.w)}`;
  if (m === "corners") return `"bbox": [${num(a.x)}, ${num(a.y)}, ${num(a.x + a.w)}, ${num(a.y + a.h)}]`;
  return `${b.cls} ${f6(cx)} ${f6(cy)} ${f6(b.w)} ${f6(b.h)}`;
}

type Line = { t: string; box?: number };

function yoloLines(boxes: Box[]): Line[] {
  return boxes.map((b, i) => ({ t: `${b.cls} ${f6(b.x + b.w / 2)} ${f6(b.y + b.h / 2)} ${f6(b.w)} ${f6(b.h)}`, box: i }));
}

function cocoLines(boxes: Box[], W: number, H: number): Line[] {
  const out: Line[] = [
    { t: "{" },
    { t: '  "images": [' },
    { t: `    { "id": 1, "file_name": "image_0001.jpg", "width": ${W}, "height": ${H} }` },
    { t: "  ]," },
    { t: '  "annotations": [' },
  ];
  boxes.forEach((b, i) => {
    const a = toPx(b, W, H);
    const comma = i < boxes.length - 1 ? "," : "";
    out.push({ t: `    { "id": ${i + 1}, "image_id": 1, "category_id": ${b.cls + 1},`, box: i });
    out.push({ t: `      "bbox": [${num(a.x)}, ${num(a.y)}, ${num(a.w)}, ${num(a.h)}], "area": ${num(a.w * a.h)}, "iscrowd": 0 }${comma}`, box: i });
  });
  out.push({ t: "  ]," }, { t: '  "categories": [' });
  CLASSES.forEach((c, i) => out.push({ t: `    { "id": ${i + 1}, "name": "${c.name}" }${i < CLASSES.length - 1 ? "," : ""}` }));
  out.push({ t: "  ]" }, { t: "}" });
  return out;
}

function vocLines(boxes: Box[], W: number, H: number): Line[] {
  const out: Line[] = [
    { t: "<annotation>" },
    { t: "  <filename>image_0001.jpg</filename>" },
    { t: "  <size>" },
    { t: `    <width>${W}</width>` },
    { t: `    <height>${H}</height>` },
    { t: "    <depth>3</depth>" },
    { t: "  </size>" },
  ];
  boxes.forEach((b, i) => {
    const a = toPx(b, W, H);
    const xmin = Math.round(a.x) + 1;
    const ymin = Math.round(a.y) + 1;
    const xmax = Math.round(a.x + a.w);
    const ymax = Math.round(a.y + a.h);
    out.push(
      { t: "  <object>", box: i },
      { t: `    <name>${CLASSES[b.cls].name}</name>`, box: i },
      { t: "    <bndbox>", box: i },
      { t: `      <xmin>${xmin}</xmin> <ymin>${ymin}</ymin>`, box: i },
      { t: `      <xmax>${xmax}</xmax> <ymax>${ymax}</ymax>`, box: i },
      { t: "    </bndbox>", box: i },
      { t: "  </object>", box: i },
    );
  });
  out.push({ t: "</annotation>" });
  return out;
}

function useCopy() {
  const [copied, setCopied] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopied(id);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(""), 1500);
      },
      () => setCopied(""),
    );
  };
  return { copied, copy };
}

function CodeBox({ id, title, lines, sel, copied, onCopy, children }: { id: string; title: string; lines: Line[]; sel: number; copied: boolean; onCopy: () => void; children?: ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg border border-border bg-inset">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-1.5 text-xs">
        <span className="font-mono text-foreground/80">{title}</span>
        <button type="button" onClick={onCopy} className="rounded-md border border-border bg-soft px-2 py-0.5 text-foreground/85 hover:bg-soft-strong" aria-label={`Copy ${title}`}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre data-format={id} className="max-h-56 overflow-auto py-1.5 font-mono text-[11px] leading-relaxed text-foreground/85">
        <div className="w-max min-w-full">
          {lines.map((l, i) => (
            <div key={i} className={`px-3 ${l.box !== undefined && l.box === sel ? "bg-accent/15" : ""}`}>
              {l.t}
            </div>
          ))}
        </div>
      </pre>
      {children}
    </div>
  );
}

function Scene() {
  return (
    <g aria-hidden>
      <rect x={0} y={0} width={640} height={250} fill="#9ec9ea" />
      <rect x={20} y={110} width={110} height={150} fill="#8a93a6" />
      <rect x={140} y={70} width={90} height={190} fill="#a3a9b8" />
      <rect x={250} y={130} width={140} height={130} fill="#7f889c" />
      <rect x={410} y={90} width={100} height={170} fill="#9aa1b2" />
      <rect x={530} y={140} width={110} height={120} fill="#868ea2" />
      {[0, 1, 2, 3].map((r) =>
        [0, 1].map((c) => <rect key={`${r}${c}`} x={160 + c * 38} y={90 + r * 40} width={20} height={22} fill="#dfe8f2" opacity={0.7} />),
      )}
      <rect x={0} y={250} width={640} height={50} fill="#c9c3b5" />
      <rect x={0} y={300} width={640} height={180} fill="#4b5160" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={i * 100 + 10} y={440} width={56} height={7} fill="#e8e8e8" />
      ))}
      <polygon points="360,316 392,262 480,262 514,316" fill="#c23b32" />
      <polygon points="372,312 398,270 432,270 432,312" fill="#cfe3f2" />
      <polygon points="440,312 440,270 476,270 500,312" fill="#cfe3f2" />
      <rect x={320} y={310} width={220} height={72} rx={14} fill="#d9443a" />
      <rect x={526} y={330} width={12} height={10} rx={2} fill="#fde68a" />
      <circle cx={370} cy={384} r={22} fill="#1f2430" />
      <circle cx={370} cy={384} r={9} fill="#9ca3af" />
      <circle cx={492} cy={384} r={22} fill="#1f2430" />
      <circle cx={492} cy={384} r={9} fill="#9ca3af" />
      <line x1={144} y1={280} x2={140} y2={342} stroke="#2b3a55" strokeWidth={9} strokeLinecap="round" />
      <line x1={158} y1={280} x2={162} y2={342} stroke="#2b3a55" strokeWidth={9} strokeLinecap="round" />
      <rect x={134} y={214} width={34} height={72} rx={9} fill="#3b82f6" />
      <circle cx={151} cy={198} r={16} fill="#f1c27d" />
      <path d="M135 196 a16 16 0 0 1 32 0 z" fill="#5b3a1e" />
      <line x1={198} y1={312} x2={194} y2={294} stroke="#a0693a" strokeWidth={5} strokeLinecap="round" />
      {[208, 220, 242, 254].map((x) => (
        <rect key={x} x={x} y={320} width={6} height={26} rx={2} fill="#8a5a31" />
      ))}
      <ellipse cx={232} cy={316} rx={34} ry={15} fill="#a0693a" />
      <circle cx={268} cy={302} r={12} fill="#a0693a" />
      <ellipse cx={263} cy={296} rx={5} ry={9} fill="#7a4a24" />
      <circle cx={272} cy={300} r={2} fill="#111" />
    </g>
  );
}

type Drag = { i: number; mode: string; px: number; py: number; start: R };

/** One street picture with up to three boxes you can drag, and the same boxes written as YOLO, COCO and Pascal VOC labels. */
export function AnnotationFormatDemo() {
  const [sizeIdx, setSizeIdx] = useState(0);
  const [boxes, setBoxes] = useState<Box[]>(START);
  const [count, setCount] = useState(3);
  const [selRaw, setSel] = useState(0);
  const [mistake, setMistake] = useState<Mistake>("none");
  const drag = useRef<Drag | null>(null);
  const { copied, copy } = useCopy();

  const [W, H] = SIZES[sizeIdx];
  const k = W / BASE_W;
  const shown = boxes.slice(0, count);
  const sel = Math.min(selRaw, count - 1);
  const minSize = Math.round(6 * k);

  const yolo = yoloLines(shown);
  const coco = cocoLines(shown, W, H);
  const voc = vocLines(shown, W, H);
  const joined = (ls: Line[]) => ls.map((l) => l.t).join("\n") + "\n";

  const setPx = (i: number, r: R) => setBoxes((bs) => bs.map((b, j) => (j === i ? { ...b, x: r.x / W, y: r.y / H, w: r.w / W, h: r.h / H } : b)));
  const roundPx = (b: Box): R => {
    const a = toPx(b, W, H);
    return { x: Math.round(a.x), y: Math.round(a.y), w: Math.round(a.w), h: Math.round(a.h) };
  };
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

  const pointAt = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    const hit = (e.target as Element).closest("[data-hit]");
    if (!hit) return;
    const i = Number(hit.getAttribute("data-box"));
    const mode = hit.getAttribute("data-hit") ?? "move";
    const p = pointAt(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
    drag.current = { i, mode, px: p.x, py: p.y, start: roundPx(boxes[i]) };
    setSel(i);
  };
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const p = pointAt(e);
    const dx = Math.round(p.x - d.px);
    const dy = Math.round(p.y - d.py);
    const s = d.start;
    if (d.mode === "move") {
      setPx(d.i, { x: clamp(s.x + dx, 0, W - s.w), y: clamp(s.y + dy, 0, H - s.h), w: s.w, h: s.h });
      return;
    }
    let x1 = s.x;
    let y1 = s.y;
    let x2 = s.x + s.w;
    let y2 = s.y + s.h;
    if (d.mode.includes("w")) x1 = clamp(x1 + dx, 0, x2 - minSize);
    if (d.mode.includes("e")) x2 = clamp(x2 + dx, x1 + minSize, W);
    if (d.mode.includes("n")) y1 = clamp(y1 + dy, 0, y2 - minSize);
    if (d.mode.includes("s")) y2 = clamp(y2 + dy, y1 + minSize, H);
    setPx(d.i, { x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
  };
  const onUp = () => {
    drag.current = null;
  };

  const onKey = (e: KeyboardEvent<SVGGElement>, i: number) => {
    const step = e.shiftKey ? 10 : 1;
    const dir: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const d = dir[e.key];
    if (!d) return;
    e.preventDefault();
    const s = roundPx(boxes[i]);
    setSel(i);
    setPx(i, { x: clamp(s.x + d[0] * step, 0, W - s.w), y: clamp(s.y + d[1] * step, 0, H - s.h), w: s.w, h: s.h });
  };

  const handle = 9 * k;
  const hitR = 22 * k;
  const stroke = 3 * k;
  const order = shown.map((_, i) => i).filter((i) => i !== sel).concat(sel);

  const errs = mistake === "none" ? [] : shown.map((b) => {
    const a = toPx(b, W, H);
    const m = misread(mistake, b, W, H);
    return { a, m, ...iouOf(a, m), line: writtenLine(mistake, b, W, H) };
  });

  return (
    <DemoFrame
      title="One picture, three label formats"
      subtitle="Drag a box to move it, drag a corner to resize it, or focus a box and use the arrow keys (Shift for 10 px). The three label files on the right follow every change."
    >
      <div data-demo="annotation-format" className="space-y-4">
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <ChoiceRow label="Image size">
            {SIZES.map(([w, h], i) => (
              <Choice key={w} active={sizeIdx === i} onClick={() => setSizeIdx(i)}>
                {w} × {h}
              </Choice>
            ))}
          </ChoiceRow>
          <ChoiceRow label="Boxes">
            {[1, 2, 3].map((n) => (
              <Choice key={n} active={count === n} onClick={() => setCount(n)}>
                {n}
              </Choice>
            ))}
          </ChoiceRow>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-3">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="h-auto w-full touch-none select-none overflow-hidden rounded-lg border border-border"
              role="group"
              aria-label={`A ${W} by ${H} street picture with ${count} labelled ${count === 1 ? "box" : "boxes"}`}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
            >
              <g transform={`scale(${W / BASE_W} ${H / BASE_H})`}>
                <Scene />
              </g>
              {errs.map((er, i) => (
                <rect
                  key={`m${i}`}
                  x={er.m.x}
                  y={er.m.y}
                  width={er.m.w}
                  height={er.m.h}
                  fill={CLASSES[shown[i].cls].color}
                  fillOpacity={0.12}
                  stroke={CLASSES[shown[i].cls].color}
                  strokeWidth={stroke}
                  strokeDasharray={`${8 * k} ${6 * k}`}
                  pointerEvents="none"
                />
              ))}
              {order.map((i) => {
                const b = shown[i];
                const a = toPx(b, W, H);
                const c = CLASSES[b.cls];
                const active = i === sel;
                const corners: [string, number, number][] = [
                  ["nw", a.x, a.y],
                  ["ne", a.x + a.w, a.y],
                  ["sw", a.x, a.y + a.h],
                  ["se", a.x + a.w, a.y + a.h],
                ];
                return (
                  <g
                    key={i}
                    tabIndex={0}
                    role="button"
                    aria-label={`${c.name} box: x ${num(a.x)}, y ${num(a.y)}, width ${num(a.w)}, height ${num(a.h)} pixels. Arrow keys move it.`}
                    onFocus={() => setSel(i)}
                    onKeyDown={(e) => onKey(e, i)}
                    className="focus:outline-none focus-visible:[&>rect:first-child]:stroke-[var(--foreground)]"
                    data-box-group={i}
                  >
                    <rect data-hit="move" data-box={i} x={a.x} y={a.y} width={a.w} height={a.h} fill={c.color} fillOpacity={active ? 0.18 : 0.08} stroke={c.color} strokeWidth={active ? stroke * 1.4 : stroke} style={{ cursor: "move" }} />
                    <rect x={a.x} y={a.y - 22 * k} width={(c.name.length * 9 + 10) * k} height={20 * k} fill={c.color} pointerEvents="none" />
                    <text x={a.x + 5 * k} y={a.y - 7 * k} fontSize={15 * k} fontWeight={600} fill="#111" pointerEvents="none">
                      {c.name}
                    </text>
                    {active &&
                      corners.map(([id, x, y]) => (
                        <g key={id}>
                          <circle cx={x} cy={y} r={handle} fill="#fff" stroke={c.color} strokeWidth={stroke} pointerEvents="none" />
                          <circle data-hit={id} data-box={i} cx={x} cy={y} r={hitR} fill="transparent" style={{ cursor: id === "nw" || id === "se" ? "nwse-resize" : "nesw-resize" }} />
                        </g>
                      ))}
                  </g>
                );
              })}
            </svg>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/80">
              {CLASSES.map((c, i) => (
                <span key={c.name} className="flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded-sm" style={{ background: c.color }} />
                  {c.name}: YOLO class {i}, COCO category {i + 1}
                </span>
              ))}
            </div>

            <ChoiceRow label="Common mistakes">
              {MISTAKES.map((m) => (
                <Choice key={m.id} active={mistake === m.id} onClick={() => setMistake(m.id)}>
                  {m.label}
                </Choice>
              ))}
            </ChoiceRow>
            <div className={`space-y-2 rounded-lg border px-3 py-2 text-sm ${mistake === "none" ? "border-border bg-soft" : "border-pink-400/50 bg-pink-400/10"}`}>
              <p>{MISTAKE_NOTE[mistake]}</p>
              {errs.map((er, i) => (
                <div key={i} data-mistake-box={i} className="space-y-0.5 border-t border-border pt-1.5 text-xs">
                  <div className="font-semibold" style={{ color: "var(--foreground)" }}>
                    <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: CLASSES[shown[i].cls].color }} />
                    {CLASSES[shown[i].cls].name}
                  </div>
                  <div className="font-mono break-all text-foreground/80">written: {er.line}</div>
                  <div className="font-mono text-foreground/80" data-misread={`${er.m.x},${er.m.y},${er.m.w},${er.m.h}`}>
                    read as: x {big(er.m.x)}, y {big(er.m.y)}, w {big(er.m.w)}, h {big(er.m.h)}
                    {er.m.x >= W || er.m.y >= H ? " (outside the image)" : ""}
                  </div>
                  <div className="font-mono" data-iou={er.iou}>
                    IoU with the intended box = {big(er.inter)} / {big(er.union)} = <span className="font-semibold text-pink-700 dark:text-pink-300">{er.iou.toFixed(3)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0 space-y-3">
            <CodeBox id="yolo" title="image_0001.txt (YOLO)" lines={yolo} sel={sel} copied={copied === "yolo"} onCopy={() => copy("yolo", joined(yolo))}>
              <p className="px-3 pb-2 text-[11px] text-foreground/65">class x_center y_center width height, each divided by the image width or height</p>
            </CodeBox>
            <CodeBox id="coco" title="instances.json (COCO)" lines={coco} sel={sel} copied={copied === "coco"} onCopy={() => copy("coco", joined(coco))}>
              <p className="px-3 pb-2 text-[11px] text-foreground/65">bbox is [x, y, width, height] in pixels from the top-left corner</p>
            </CodeBox>
            <CodeBox id="voc" title="image_0001.xml (Pascal VOC)" lines={voc} sel={sel} copied={copied === "voc"} onCopy={() => copy("voc", joined(voc))}>
              <p className="px-3 pb-2 text-[11px] text-foreground/65">VOC counts pixels from 1; COCO and YOLO from 0.</p>
            </CodeBox>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
