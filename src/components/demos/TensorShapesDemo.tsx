"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { DemoFrame, Slider } from "./ui";
import { Choice, ChoiceRow, fmtBytes, fmtInt, shapeText } from "./toolbox/Choice";

type Obj = "scalar" | "vector" | "gray" | "color" | "batch" | "video";
type Layout = "nhwc" | "nchw";
type DType = "uint8" | "float32" | "float64";
type Axis = "N" | "T" | "H" | "W" | "C" | "L";
type Dims = { N: number; H: number; W: number; C: number };
type Spec = number | "all";

const OBJECTS: { id: Obj; label: string; what: string }[] = [
  { id: "scalar", label: "Scalar", what: "one number, such as a loss value or a learning rate" },
  { id: "vector", label: "Vector", what: "a list of numbers, such as the features of one example" },
  { id: "gray", label: "Gray image", what: "a grid of brightness values, one per pixel" },
  { id: "color", label: "Color image", what: "a grid of pixels with C numbers each (red, green, blue)" },
  { id: "batch", label: "Batch of images", what: "N color images of the same size, stacked so a network can process them together" },
  { id: "video", label: "Video clip", what: "T frames in time, each a color image" },
];

const BYTES: Record<DType, number> = { uint8: 1, float32: 4, float64: 8 };
const DTYPE_NOTE: Record<DType, string> = {
  uint8: "whole numbers 0 to 255: how image files store pixels",
  float32: "decimal numbers with about 7 digits: what neural networks compute with",
  float64: "decimal numbers with about 16 digits: NumPy's default for decimals",
};

const CH_COLORS = ["#f87171", "#34d399", "#60a5fa", "#fbbf24"];
const ACCENT = "#7c5cff";

const AXIS_NAME: Record<Axis, string> = { N: "images", T: "frames", H: "rows", W: "columns", C: "channels", L: "entries" };

function axesOf(obj: Obj, layout: Layout): Axis[] {
  const first: Axis = obj === "video" ? "T" : "N";
  switch (obj) {
    case "scalar":
      return [];
    case "vector":
      return ["L"];
    case "gray":
      return ["H", "W"];
    case "color":
      return layout === "nhwc" ? ["H", "W", "C"] : ["C", "H", "W"];
    default:
      return layout === "nhwc" ? [first, "H", "W", "C"] : [first, "C", "H", "W"];
  }
}

const sizeOf = (a: Axis, d: Dims) => (a === "T" ? d.N : a === "L" ? d.W : d[a]);

const EXPRS: { label: string; items: (number | "all" | "...")[] }[] = [
  { label: "x", items: [] },
  { label: "x[0]", items: [0] },
  { label: "x[:, :, 0]", items: ["all", "all", 0] },
  { label: "x[..., 0]", items: ["...", 0] },
];

type Resolved = { ok: true; spec: Spec[] } | { ok: false; error: string };

/** Expand an index expression to one entry per axis, as NumPy does. */
function resolve(items: (number | "all" | "...")[], ndim: number): Resolved {
  const explicit = items.filter((i) => i !== "...").length;
  if (explicit > ndim) {
    return {
      ok: false,
      error: `IndexError: too many indices for array: array is ${ndim}-dimensional, but ${explicit} ${explicit === 1 ? "was" : "were"} indexed`,
    };
  }
  const spec: Spec[] = [];
  for (const it of items) {
    if (it === "...") for (let k = 0; k < ndim - explicit; k++) spec.push("all");
    else spec.push(it);
  }
  while (spec.length < ndim) spec.push("all");
  return { ok: true, spec };
}

function fixedMeaning(a: Axis, obj: Obj, C: number) {
  switch (a) {
    case "N":
      return "N = 0, the first image";
    case "T":
      return "T = 0, the first frame";
    case "H":
      return "H = 0, the top row";
    case "W":
      return obj === "vector" ? "the first entry" : "W = 0, the left column";
    case "L":
      return "the first entry";
    case "C":
      return C === 3 || C === 4 ? "C = 0, the red channel" : "C = 0, the first channel";
  }
}

const REAL: Record<Obj, { dims: number[]; text: string }> = {
  scalar: { dims: [], text: "one number" },
  vector: { dims: [512], text: "a vector of 512 features" },
  gray: { dims: [28, 28], text: "a 28 × 28 MNIST digit" },
  color: { dims: [224, 224, 3], text: "a 224 × 224 color image" },
  batch: { dims: [32, 224, 224, 3], text: "a batch of 32 color images of 224 × 224" },
  video: { dims: [16, 224, 224, 3], text: "16 frames of 224 × 224" },
};

/** Nested boxes, outermost axis first: (N (H (W (C)))). */
function Nest({ axes, d, i = 0 }: { axes: Axis[]; d: Dims; i?: number }): ReactNode {
  if (i >= axes.length) return <span className="px-1 font-mono text-xs text-foreground/70">number</span>;
  const a = axes[i];
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-soft px-1.5 py-1">
      <span className="font-mono text-xs whitespace-nowrap text-accent-2">
        {sizeOf(a, d)} {AXIS_NAME[a]} of
      </span>
      <Nest axes={axes} d={d} i={i + 1} />
    </span>
  );
}

export function TensorShapesDemo() {
  const [obj, setObj] = useState<Obj>("color");
  const [layout, setLayout] = useState<Layout>("nhwc");
  const [dtype, setDtype] = useState<DType>("uint8");
  const [dims, setDims] = useState<Dims>({ N: 2, H: 4, W: 5, C: 3 });
  const [expr, setExpr] = useState(0);

  const axes = axesOf(obj, layout);
  const shape = axes.map((a) => sizeOf(a, dims));
  const count = shape.reduce((p, v) => p * v, 1);
  const bytes = count * BYTES[dtype];
  const res = resolve(EXPRS[expr].items, axes.length);
  const hasChannels = axes.includes("C");

  const sel = (named: Partial<Record<Axis, number>>) => {
    if (!res.ok) return false;
    return axes.every((a, i) => res.spec[i] === "all" || res.spec[i] === named[a]);
  };
  const filtering = res.ok && res.spec.some((s) => s !== "all");
  const resultShape = res.ok ? axes.filter((_, i) => res.spec[i] === "all").map((a) => sizeOf(a, dims)) : [];
  const resultAxes = res.ok ? axes.filter((_, i) => res.spec[i] === "all") : [];
  const fixed = res.ok ? axes.filter((_, i) => res.spec[i] !== "all") : [];
  const resultCount = resultShape.reduce((p, v) => p * v, 1);

  // ---- drawing ----
  const many = obj === "batch" || obj === "video";
  const s = many ? 16 : obj === "vector" ? 26 : 22;
  const gap = 10;
  const { H, W, C, N } = dims;
  const fill = (on: boolean) => (filtering ? (on ? 0.95 : 0.12) : 0.55);
  const stroke = (on: boolean) => (filtering && on ? ACCENT : "currentColor");
  const strokeOp = (on: boolean) => (filtering && on ? 1 : 0.25);

  const cell = (key: string, x: number, y: number, w: number, h: number, color: string, on: boolean) => (
    <rect
      key={key}
      x={x}
      y={y}
      width={w}
      height={h}
      fill={color}
      fillOpacity={fill(on)}
      stroke={stroke(on)}
      strokeOpacity={strokeOp(on)}
      strokeWidth={filtering && on ? 1.5 : 0.75}
    />
  );

  /** One color image (H, W, C) at (x0, y0); n is its position in the batch, if any. */
  const imageBlock = (x0: number, y0: number, n: number | null) => {
    const out: ReactNode[] = [];
    const base: Partial<Record<Axis, number>> = n === null ? {} : { N: n, T: n };
    if (layout === "nhwc") {
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          for (let c = 0; c < C; c++) {
            const on = sel({ ...base, H: y, W: x, C: c });
            out.push(cell(`${n}-${y}-${x}-${c}`, x0 + x * s + (c * s) / C, y0 + y * s, s / C, s, CH_COLORS[c], on));
          }
    } else {
      for (let c = 0; c < C; c++) {
        const px = x0 + c * (W * s + gap);
        out.push(
          <text key={`l${n}-${c}`} x={px} y={y0 - 4} fontSize={11} fill="currentColor" opacity={0.7}>
            c = {c}
          </text>,
        );
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            const on = sel({ ...base, H: y, W: x, C: c });
            out.push(cell(`${n}-${c}-${y}-${x}`, px + x * s, y0 + y * s, s, s, CH_COLORS[c], on));
          }
      }
    }
    return out;
  };
  const blockW = layout === "nhwc" ? W * s : C * W * s + (C - 1) * gap;
  const blockH = H * s + (layout === "nchw" ? 16 : 0);

  let vbW = 0;
  let vbH = 0;
  let content: ReactNode[] = [];
  const PAD = 30;

  if (obj === "scalar") {
    vbW = 160;
    vbH = 90;
    content = [
      <rect key="s" x={55} y={15} width={50} height={50} rx={4} fill={ACCENT} fillOpacity={0.45} stroke={ACCENT} />,
      <text key="t" x={80} y={46} textAnchor="middle" fontSize={16} fill="currentColor">
        {dtype === "uint8" ? "7" : "0.25"}
      </text>,
      <text key="n" x={80} y={84} textAnchor="middle" fontSize={11} fill="currentColor" opacity={0.6}>
        no axes: shape ()
      </text>,
    ];
  } else if (obj === "vector") {
    vbW = PAD + dims.W * s + 20;
    vbH = s + 50;
    content = Array.from({ length: dims.W }, (_, i) => {
      const on = sel({ L: i });
      return cell(`v${i}`, PAD + i * s, 16, s, s, ACCENT, on);
    });
    content.push(
      <text key="ax" x={PAD} y={16 + s + 18} fontSize={11} fill="currentColor" opacity={0.7}>
        axis 0: {dims.W} entries →
      </text>,
    );
  } else if (obj === "gray") {
    vbW = PAD + W * s + 20;
    vbH = 16 + H * s + 30;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const on = sel({ H: y, W: x });
        const shade = 0.25 + 0.6 * ((x + y) / Math.max(1, H + W - 2));
        content.push(
          <rect
            key={`g${y}-${x}`}
            x={PAD + x * s}
            y={16 + y * s}
            width={s}
            height={s}
            fill="currentColor"
            fillOpacity={filtering ? (on ? 0.85 : 0.08) : shade}
            stroke={stroke(on)}
            strokeOpacity={strokeOp(on)}
            strokeWidth={filtering && on ? 1.5 : 0.75}
          />,
        );
      }
    content.push(
      <text key="w" x={PAD} y={16 + H * s + 18} fontSize={11} fill="currentColor" opacity={0.7}>
        W = {W} columns →
      </text>,
      <text key="h" x={14} y={16} fontSize={11} fill="currentColor" opacity={0.7} transform={`rotate(90 14 16)`}>
        H = {H} rows →
      </text>,
    );
  } else if (obj === "color") {
    const top = 16 + (layout === "nchw" ? 16 : 0);
    vbW = PAD + blockW + 20;
    vbH = top + H * s + 30;
    content = imageBlock(PAD, top, null);
    content.push(
      <text key="w" x={PAD} y={top + H * s + 18} fontSize={11} fill="currentColor" opacity={0.7}>
        W = {W} →
      </text>,
      <text key="h" x={14} y={top} fontSize={11} fill="currentColor" opacity={0.7} transform={`rotate(90 14 ${top})`}>
        H = {H} →
      </text>,
    );
  } else {
    const MAXW = layout === "nchw" ? 760 : 620;
    const bw = blockW + 20;
    const perRow = Math.max(1, Math.min(N, Math.floor((MAXW - 10) / (bw + 12))));
    const rows = Math.ceil(N / perRow);
    const bh = blockH + 40;
    vbW = 10 + perRow * (bw + 12);
    vbH = rows * (bh + 12) + 4;
    const letter = obj === "video" ? "t" : "n";
    for (let n = 0; n < N; n++) {
      const bx = 10 + (n % perRow) * (bw + 12);
      const by = 4 + Math.floor(n / perRow) * (bh + 12);
      const whole = res.ok && res.spec[0] !== "all" && res.spec[0] === n;
      content.push(
        <rect
          key={`b${n}`}
          x={bx}
          y={by}
          width={bw}
          height={bh}
          rx={8}
          fill="currentColor"
          fillOpacity={0.03}
          stroke={whole ? ACCENT : "currentColor"}
          strokeOpacity={whole ? 1 : 0.25}
          strokeWidth={whole ? 2 : 1}
        />,
        <text key={`bt${n}`} x={bx + 10} y={by + 16} fontSize={12} fontWeight={600} fill="currentColor" opacity={0.8}>
          {letter} = {n}
        </text>,
        ...imageBlock(bx + 10, by + 24 + (layout === "nchw" ? 16 : 0), n),
      );
    }
  }

  const conv =
    obj === "color"
      ? layout === "nhwc"
        ? "x.transpose(2, 0, 1)   # (H, W, C) -> (C, H, W)"
        : "x.transpose(1, 2, 0)   # (C, H, W) -> (H, W, C)"
      : layout === "nhwc"
        ? `x.transpose(0, 3, 1, 2)   # (${axes[0]}, H, W, C) -> (${axes[0]}, C, H, W)`
        : `x.transpose(0, 2, 3, 1)   # (${axes[0]}, C, H, W) -> (${axes[0]}, H, W, C)`;

  const real = REAL[obj];
  const realCount = real.dims.reduce((p, v) => p * v, 1);
  const set = (k: keyof Dims) => (v: number) => setDims((d) => ({ ...d, [k]: v }));
  const sliders: { k: keyof Dims; label: string; max: number }[] = [];
  if (obj === "batch" || obj === "video") sliders.push({ k: "N", label: obj === "video" ? "T (frames)" : "N (images)", max: 6 });
  if (obj === "gray" || obj === "color" || obj === "batch" || obj === "video") sliders.push({ k: "H", label: "H (height)", max: 8 });
  if (obj !== "scalar") sliders.push({ k: "W", label: obj === "vector" ? "length" : "W (width)", max: 8 });
  if (hasChannels) sliders.push({ k: "C", label: "C (channels)", max: 4 });

  return (
    <DemoFrame
      title="Tensor shapes"
      subtitle="Pick an object and see how it is stored as an array: its axes, shape, data type and memory. Then try an index expression to see which numbers it selects."
    >
      <div data-demo="tensor-shapes" className="space-y-4">
        <ChoiceRow label="Object">
          {OBJECTS.map((o) => (
            <Choice key={o.id} active={obj === o.id} onClick={() => setObj(o.id)}>
              {o.label}
            </Choice>
          ))}
        </ChoiceRow>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0 space-y-3">
            <div className="rounded-xl border border-border bg-inset p-3">
              <svg
                viewBox={`0 0 ${vbW} ${vbH}`}
                className="mx-auto block h-auto w-full text-foreground"
                style={{ maxWidth: Math.max(220, vbW * (obj === "scalar" ? 1.3 : 1.15)) }}
                role="img"
                aria-label={`A ${OBJECTS.find((o) => o.id === obj)?.label.toLowerCase()} drawn as blocks, shape ${shapeText(shape)}${
                  filtering ? `, with the elements selected by ${EXPRS[expr].label} highlighted` : ""
                }.`}
              >
                {content}
              </svg>
            </div>
            <p className="text-sm text-foreground/70">
              {OBJECTS.find((o) => o.id === obj)?.label}: {OBJECTS.find((o) => o.id === obj)?.what}.
            </p>
            <div className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="mr-1 text-xs font-semibold tracking-wider text-foreground/55 uppercase">Nesting</span>
              <div className="max-w-full overflow-x-auto">
                {axes.length ? <Nest axes={axes} d={dims} /> : <span className="font-mono text-xs">a single number</span>}
              </div>
            </div>
          </div>

          <div className="min-w-0 space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-soft p-2">
                <div className="text-xs text-foreground/60">shape</div>
                <div className="font-mono text-sm text-accent-2">{shapeText(shape)}</div>
              </div>
              <div className="rounded-lg bg-soft p-2">
                <div className="text-xs text-foreground/60">ndim</div>
                <div className="font-mono text-sm text-accent-2">{axes.length}</div>
              </div>
              <div className="rounded-lg bg-soft p-2">
                <div className="text-xs text-foreground/60">size</div>
                <div className="font-mono text-sm text-accent-2">{fmtInt(count)}</div>
              </div>
            </div>

            <ChoiceRow label="dtype">
              {(Object.keys(BYTES) as DType[]).map((t) => (
                <Choice key={t} active={dtype === t} onClick={() => setDtype(t)}>
                  {t}
                </Choice>
              ))}
            </ChoiceRow>
            <p className="text-sm text-foreground/75">
              <span className="font-mono">{dtype}</span>: {BYTES[dtype]} byte{BYTES[dtype] > 1 ? "s" : ""} per number, {DTYPE_NOTE[dtype]}.
            </p>
            <div className="rounded-lg border border-border bg-panel p-3 text-sm">
              <div>
                Memory: {shape.length ? shape.join(" × ") : "1"} = {fmtInt(count)} numbers × {BYTES[dtype]} = <b>{fmtBytes(bytes)}</b>
              </div>
              <div className="mt-1 text-foreground/65">
                At real size, {real.text} {real.dims.length ? `(${real.dims.join(" × ")})` : ""} takes {fmtBytes(realCount * BYTES[dtype])}.
              </div>
            </div>

            {hasChannels ? (
              <div className="space-y-2">
                <ChoiceRow label="Layout">
                  <Choice active={layout === "nhwc"} onClick={() => setLayout("nhwc")} title="TensorFlow, Keras, OpenCV, Matplotlib">
                    channels last (NHWC)
                  </Choice>
                  <Choice active={layout === "nchw"} onClick={() => setLayout("nchw")} title="PyTorch">
                    channels first (NCHW)
                  </Choice>
                </ChoiceRow>
                <p className="text-sm text-foreground/70">
                  {layout === "nhwc"
                    ? "Channels last: each pixel holds its C numbers side by side. Used by NumPy images, OpenCV, Matplotlib, TensorFlow and Keras."
                    : "Channels first: one full plane per channel. Used by PyTorch."}{" "}
                  Convert with <code className="font-mono text-xs">{conv}</code>
                </p>
              </div>
            ) : (
              <p className="text-sm text-foreground/60">This object has no channel axis, so channels first and channels last are the same.</p>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              {sliders.map((sl) => (
                <Slider key={sl.k} label={sl.label} value={dims[sl.k]} min={1} max={sl.max} step={1} onChange={set(sl.k)} format={(v) => String(v)} />
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-panel p-3">
          <ChoiceRow label="Index">
            {EXPRS.map((e, i) => (
              <Choice key={e.label} active={expr === i} onClick={() => setExpr(i)}>
                <span className="font-mono">{e.label}</span>
              </Choice>
            ))}
          </ChoiceRow>
          <div className="mt-2 text-sm" aria-live="polite">
            {!res.ok ? (
              <p className="font-mono text-xs text-red-400">{res.error}</p>
            ) : !filtering ? (
              <p className="text-foreground/75">
                <span className="font-mono">x</span> is the whole array: {fmtInt(count)} {count === 1 ? "number" : "numbers"}, shape {shapeText(shape)}.
              </p>
            ) : (
              <p className="text-foreground/80">
                <span className="font-mono">{EXPRS[expr].label}</span> fixes {fixed.map((a) => fixedMeaning(a, obj, C)).join(" and ")}. It keeps{" "}
                {resultAxes.length ? `the axes (${resultAxes.join(", ")})` : "no axis"}: result shape{" "}
                <b className="font-mono">{shapeText(resultShape)}</b>, {fmtInt(resultCount)} of {fmtInt(count)} numbers (highlighted).
              </p>
            )}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
