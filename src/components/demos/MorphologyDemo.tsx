"use client";

import { useEffect, useMemo, useState } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import type { Img, Shape } from "./opencv/imgproc";
import { blank, countWhite, morph, structuringElement } from "./opencv/imgproc";

type MorphOp = "erode" | "dilate" | "open" | "close" | "gradient";

const OPS: { id: MorphOp; label: string; note: string }[] = [
  { id: "erode", label: "Erode", note: "A pixel stays white only if every pixel under the kernel is white. White regions shrink, specks and thin lines vanish." },
  { id: "dilate", label: "Dilate", note: "A pixel becomes white if any pixel under the kernel is white. White regions grow, small holes and gaps fill." },
  { id: "open", label: "Open", note: "Erode, then dilate with the same kernel. Removes specks and thin bridges; large shapes keep about their size." },
  { id: "close", label: "Close", note: "Dilate, then erode. Fills small holes and narrow gaps; large shapes keep about their size." },
  { id: "gradient", label: "Gradient", note: "Dilation minus erosion: what is left is a band along every outline." },
];

const SHAPES: { id: Shape; label: string }[] = [
  { id: "rect", label: "rectangle" },
  { id: "ellipse", label: "ellipse" },
  { id: "cross", label: "cross" },
];

const W = 28;
const H = 18;
const CELL = 14;

/** A small binary test image: shapes with holes, a thin line, a bridge and some specks. */
function makeGrid(): Img {
  const img = blank(W, H, 1);
  const set = (x: number, y: number, v = 255) => {
    if (x >= 0 && y >= 0 && x < W && y < H) img.data[y * W + x] = v;
  };
  // a rectangle with two holes
  for (let y = 2; y <= 9; y++) for (let x = 2; x <= 10; x++) set(x, y);
  set(5, 5, 0);
  set(7, 6, 0);
  set(8, 6, 0);
  // a disc
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - 19) ** 2 + (y - 5) ** 2 <= 12) set(x, y);
  // two blobs joined by a thin bridge
  for (let y = 12; y <= 16; y++) for (let x = 3; x <= 7; x++) set(x, y);
  for (let y = 12; y <= 16; y++) for (let x = 13; x <= 17; x++) set(x, y);
  for (let x = 8; x <= 12; x++) set(x, 14);
  // a thin diagonal line
  for (let i = 0; i < 6; i++) set(21 + i, 11 + i);
  // isolated specks (noise)
  for (const [x, y] of [
    [13, 2],
    [25, 2],
    [14, 9],
    [26, 8],
    [1, 15],
    [21, 15],
  ])
    set(x, y);
  // a gap in the disc
  set(19, 5, 0);
  return img;
}

type Pass = { op: "erode" | "dilate"; input: Img; output: Img };

function makePasses(src: Img, op: MorphOp, se: number[], k: number, it: number): { passes: Pass[]; final: Img } {
  const passes: Pass[] = [];
  const run = (input: Img, o: "erode" | "dilate") => {
    let cur = input;
    for (let i = 0; i < it; i++) {
      const out = morph(cur, se, k, o, 1);
      passes.push({ op: o, input: cur, output: out });
      cur = out;
    }
    return cur;
  };
  if (op === "erode" || op === "dilate") return { passes, final: run(src, op) };
  if (op === "open") return { passes, final: run(run(src, "erode"), "dilate") };
  if (op === "close") return { passes, final: run(run(src, "dilate"), "erode") };
  const d = run(src, "dilate");
  const e = run(src, "erode");
  const final = blank(W, H, 1);
  for (let i = 0; i < final.data.length; i++) final.data[i] = d.data[i] - e.data[i];
  return { passes, final };
}

const N = W * H;

export function MorphologyDemo() {
  const [op, setOp] = useState<MorphOp>("open");
  const [shape, setShape] = useState<Shape>("rect");
  const shapeLabel = SHAPES.find((s) => s.id === shape)!.label;
  const [k, setK] = useState(3);
  const [it, setIt] = useState(1);
  // position of the kernel while stepping: pass * N + pixel; null shows the finished result
  const [pos, setPos] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);

  const src = useMemo(() => makeGrid(), []);
  const se = useMemo(() => structuringElement(shape, k), [shape, k]);
  const { passes, final } = useMemo(() => makePasses(src, op, se, k, it), [src, op, se, k, it]);
  const total = passes.length * N;

  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => {
      const next = (pos ?? -1) + 1;
      if (next >= total) {
        setPlaying(false);
        setPos(null);
      } else setPos(next);
    }, 20);
    return () => clearTimeout(id);
  }, [playing, pos, total]);

  const reset = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPos(null);
    setPlaying(false);
  };

  const stepping = pos !== null;
  const passIdx = stepping ? Math.floor(pos / N) : passes.length - 1;
  const pixel = stepping ? pos % N : N;
  const pass = passes[passIdx];
  const cx = pixel % W;
  const cy = Math.floor(pixel / W);
  const r = (k - 1) / 2;

  // the numbers under the kernel at the current position
  let under = 0;
  let white = 0;
  if (stepping) {
    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k; j++) {
        if (!se[i * k + j]) continue;
        const x = cx + j - r;
        const y = cy + i - r;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        under++;
        if (pass.input.data[y * W + x]) white++;
      }
    }
  }
  const outWhite = stepping ? pass.output.data[pixel] > 0 : false;

  const advance = (n: number) => setPos((p) => Math.min(total - 1, (p ?? -1) + n));

  const grid = (img: Img, label: string, opts: { built?: number; kernel?: boolean; diff?: Img }) => (
    <svg viewBox={`0 0 ${W * CELL} ${H * CELL}`} className="h-auto w-full" role="img" aria-label={label}>
      <rect width={W * CELL} height={H * CELL} fill="currentColor" opacity={0.06} />
      {Array.from({ length: N }, (_, i) => {
        const x = i % W;
        const y = Math.floor(i / W);
        const unknown = opts.built !== undefined && i >= opts.built;
        const on = img.data[i] > 0;
        const changed = opts.diff && !unknown && (opts.diff.data[i] > 0) !== on;
        return (
          <rect
            key={i}
            x={x * CELL + 0.5}
            y={y * CELL + 0.5}
            width={CELL - 1}
            height={CELL - 1}
            rx={1.5}
            fill={unknown ? "currentColor" : on ? (changed ? "#34d399" : "#e2e8f0") : changed ? "#f472b6" : "#0f172a"}
            opacity={unknown ? 0.08 : 1}
          />
        );
      })}
      {opts.kernel &&
        stepping &&
        se.map((v, i) =>
          v ? (
            <rect
              key={`k${i}`}
              x={(cx + (i % k) - r) * CELL}
              y={(cy + Math.floor(i / k) - r) * CELL}
              width={CELL}
              height={CELL}
              fill="#fbbf24"
              fillOpacity={0.35}
              stroke="#fbbf24"
              strokeWidth={1.5}
            />
          ) : null,
        )}
      {opts.built !== undefined && stepping && (
        <rect x={cx * CELL} y={cy * CELL} width={CELL} height={CELL} fill="none" stroke="#fbbf24" strokeWidth={2.5} />
      )}
    </svg>
  );

  const info = OPS.find((o) => o.id === op)!;
  const chip = (active: boolean) =>
    `rounded-md px-2.5 py-1 text-xs ${active ? "bg-accent text-white" : "bg-soft text-foreground/75 hover:bg-soft-strong"}`;
  const passName = (p: Pass, i: number) => `pass ${i + 1} of ${passes.length}: ${p.op === "erode" ? "erosion" : "dilation"}`;
  const inWhite = countWhite(src);
  const outCount = countWhite(final);

  return (
    <DemoFrame
      title="Morphology: erode, dilate, open and close"
      subtitle="A small black-and-white image with holes, a thin bridge, a thin line and specks of noise. Choose an operation and a kernel, then step through to watch the kernel slide and the output appear pixel by pixel."
    >
      <div data-demo="morphology" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-foreground/60">Operation:</span>
            {OPS.map((o) => (
              <button key={o.id} data-op={o.id} onClick={() => reset(setOp)(o.id)} className={chip(op === o.id)}>
                {o.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-foreground/60">Kernel shape:</span>
            {SHAPES.map((s) => (
              <button key={s.id} data-shape={s.id} onClick={() => reset(setShape)(s.id)} className={chip(shape === s.id)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
          <Slider label="Kernel size" value={k} min={3} max={7} step={2} format={(v) => `${v} × ${v}`} onChange={reset(setK)} />
          <Slider label="Iterations" value={it} min={1} max={3} step={1} format={(v) => String(v)} onChange={reset(setIt)} />
          <div className="flex items-center gap-2">
            <span className="text-xs text-foreground/60">Kernel:</span>
            <svg viewBox={`0 0 ${7 * 10} ${7 * 10}`} className="h-12 w-12" role="img" aria-label={`${k} by ${k} ${shapeLabel} kernel`}>
              {se.map((v, i) => (
                <rect
                  key={i}
                  x={((7 - k) / 2 + (i % k)) * 10 + 0.5}
                  y={((7 - k) / 2 + Math.floor(i / k)) * 10 + 0.5}
                  width={9}
                  height={9}
                  rx={1}
                  fill={v ? "#fbbf24" : "currentColor"}
                  opacity={v ? 0.9 : 0.12}
                />
              ))}
            </svg>
          </div>
        </div>

        <p className="text-sm text-foreground/80">{info.note}</p>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="min-w-0">
            <p className="mb-1 text-xs text-foreground/60">
              {stepping ? `Input of ${passName(pass, passIdx)}` : "Input"}{" "}
              <span className="font-mono text-foreground/80">({countWhite(stepping ? pass.input : src)} white)</span>
            </p>
            <div className="overflow-hidden rounded-lg border border-border">{grid(stepping ? pass.input : src, "Input grid", { kernel: true })}</div>
          </div>
          <div className="min-w-0">
            <p className="mb-1 text-xs text-foreground/60">
              {stepping ? `Output of ${passName(pass, passIdx)}, being built` : `Result of ${info.label.toLowerCase()}`}{" "}
              {!stepping && (
                <span data-white={outCount} className="font-mono text-foreground/80">
                  ({outCount} white, {outCount >= inWhite ? "+" : "−"}
                  {Math.abs(outCount - inWhite)})
                </span>
              )}
            </p>
            <div className="overflow-hidden rounded-lg border border-border">
              {grid(stepping ? pass.output : final, "Output grid", { built: stepping ? pixel + 1 : undefined, diff: stepping ? pass.input : src })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => advance(1)} primary>
            Step
          </Button>
          <Button onClick={() => advance(W - (stepping ? cx : 0))}>Next row</Button>
          <Button onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : stepping ? "Play" : "Play from the start"}</Button>
          <Button
            onClick={() => {
              setPlaying(false);
              setPos(null);
            }}
            disabled={!stepping}
          >
            Show the result
          </Button>
          <span className="flex items-center gap-3 text-xs text-foreground/60">
            <span className="flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-sm bg-[#34d399]" aria-hidden /> turned white
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-sm bg-[#f472b6]" aria-hidden /> turned black
            </span>
          </span>
        </div>

        <div className="min-h-[3.5rem] rounded-lg bg-inset px-3 py-2 text-sm text-foreground/85">
          {stepping ? (
            <p>
              Pixel (x = {cx}, y = {cy}): <span className="font-mono">{white}</span> of <span className="font-mono">{under}</span> pixels under the kernel are
              white.{" "}
              {pass.op === "erode"
                ? white === under
                  ? "All of them are white, so erosion keeps the pixel white."
                  : "Not all of them are white, so erosion makes the pixel black."
                : white > 0
                  ? "At least one is white, so dilation makes the pixel white."
                  : "None is white, so dilation leaves the pixel black."}{" "}
              Output: <span className={`font-mono ${outWhite ? "text-emerald-300" : "text-pink-300"}`}>{outWhite ? 255 : 0}</span>.
            </p>
          ) : (
            <p>
              The input has <span className="font-mono">{inWhite}</span> white pixels; after {info.label.toLowerCase()} with a {k} × {k} {shapeLabel} kernel
              {it > 1 ? ` and ${it} iterations` : ""} there are <span className="font-mono">{outCount}</span>. Press Step to watch it happen.
            </p>
          )}
        </div>
      </div>
    </DemoFrame>
  );
}
