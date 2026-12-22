"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import {
  LAPLACIAN,
  SOBEL_X,
  SOBEL_Y,
  addNoise,
  convolve,
  gaussianKernel,
  loadGrayImage,
  makeScene,
  paint,
} from "./vision/image";
import type { Border, Gray, Kernel, ViewMode } from "./vision/image";
import { KernelView } from "./vision/KernelView";
import { addSaltPepper, median3, windowAt } from "./filters/noise";
import { NumbersPanel } from "./filters/NumbersPanel";

type KernelId =
  | "identity"
  | "box3"
  | "box5"
  | "gaussian"
  | "median"
  | "sharpen"
  | "sobelx"
  | "sobely"
  | "magnitude"
  | "laplacian"
  | "emboss"
  | "custom";

type NoiseType = "gaussian" | "salt";
type View = "side" | "split";

const KERNELS: { id: KernelId; label: string; note: string }[] = [
  { id: "identity", label: "Identity", note: "A single 1 in the middle copies the image unchanged." },
  { id: "box3", label: "Box blur 3×3", note: "Each output pixel is the plain average of a 3 × 3 patch." },
  { id: "box5", label: "Box blur 5×5", note: "The average of a 5 × 5 patch: stronger blur, fine stripes disappear." },
  {
    id: "gaussian",
    label: "Gaussian",
    note: "A weighted average: near pixels count more than far ones. A larger σ gives a wider bell and a stronger blur.",
  },
  {
    id: "median",
    label: "Median 3×3",
    note: "Not a convolution: it sorts the 9 pixels of the window and keeps the middle one. Single black or white specks vanish, edges stay sharp.",
  },
  {
    id: "sharpen",
    label: "Sharpen",
    note: "Identity plus an edge kernel: the image plus its edges, so edges get more contrast.",
  },
  {
    id: "sobelx",
    label: "Sobel x",
    note: "Right column minus left column: responds to vertical edges. Cyan means brighter to the right, pink brighter to the left.",
  },
  {
    id: "sobely",
    label: "Sobel y",
    note: "Bottom row minus top row: responds to horizontal edges. Cyan means brighter below, pink brighter above.",
  },
  {
    id: "magnitude",
    label: "Gradient magnitude",
    note: "Runs Sobel x and Sobel y, then combines them: strength √(Gx² + Gy²), direction atan2(Gy, Gx).",
  },
  {
    id: "laplacian",
    label: "Laplacian",
    note: "Four neighbours minus 4 × the centre: zero on flat areas and smooth ramps, large at thin lines and corners.",
  },
  { id: "emboss", label: "Emboss", note: "An edge kernel along the diagonal plus the image: looks lit from one side." },
  { id: "custom", label: "Custom", note: "Type your own 3 × 3 kernel." },
];

const FIXED: Partial<Record<KernelId, Kernel>> = {
  identity: { size: 3, data: [0, 0, 0, 0, 1, 0, 0, 0, 0] },
  box3: { size: 3, data: Array(9).fill(1 / 9) },
  box5: { size: 5, data: Array(25).fill(1 / 25) },
  sharpen: { size: 3, data: [0, -1, 0, -1, 5, -1, 0, -1, 0] },
  sobelx: SOBEL_X,
  sobely: SOBEL_Y,
  laplacian: LAPLACIAN,
  emboss: { size: 3, data: [-2, -1, 0, -1, 1, 1, 0, 1, 2] },
};

const MAX_SIDE = 256;

function round(v: number, d = 2) {
  const f = 10 ** d;
  return Math.round(v * f) / f;
}

const PRESETS: { label: string; kernel: KernelId; noiseType: NoiseType; noise: number }[] = [
  { label: "Grainy noise + Gaussian", kernel: "gaussian", noiseType: "gaussian", noise: 0.15 },
  { label: "Salt and pepper + median", kernel: "median", noiseType: "salt", noise: 0.1 },
  { label: "Salt and pepper + Gaussian", kernel: "gaussian", noiseType: "salt", noise: 0.1 },
];

export function FilterPlayground({
  title = "Filter playground: classic kernels on an image",
  subtitle = "Pick a kernel and compare the input (left) with the filtered output (right). Click a pixel to see the numbers behind it. Upload a photo to try your own; it never leaves your browser.",
  initialKernel = "gaussian",
}: {
  title?: string;
  subtitle?: string;
  initialKernel?: KernelId;
}) {
  const [upload, setUpload] = useState<Gray | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [noise, setNoise] = useState(0);
  const [noiseType, setNoiseType] = useState<NoiseType>("gaussian");
  const [kernelId, setKernelId] = useState<KernelId>(initialKernel);
  const [sigma, setSigma] = useState(1);
  const [custom, setCustom] = useState<string[]>(["0", "-1", "0", "-1", "4", "-1", "0", "-1", "0"]);
  const [border, setBorder] = useState<Border>("edge");
  const [signedView, setSignedView] = useState<"signed" | "abs">("signed");
  const [magView, setMagView] = useState<"abs" | "direction">("abs");
  const [view, setView] = useState<View>("side");
  const [split, setSplit] = useState(0.5);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [pinned, setPinned] = useState<{ x: number; y: number } | null>(null);

  const inRef = useRef<HTMLCanvasElement>(null);
  const outRef = useRef<HTMLCanvasElement>(null);
  const splitInRef = useRef<HTMLCanvasElement>(null);
  const splitOutRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const base = useMemo(() => upload ?? makeScene(), [upload]);
  const input = useMemo(
    () => (noiseType === "salt" ? addSaltPepper(base, noise) : addNoise(base, noise)),
    [base, noise, noiseType],
  );

  const kernel: Kernel = useMemo(() => {
    if (kernelId === "gaussian") return gaussianKernel(sigma);
    if (kernelId === "custom") return { size: 3, data: custom.map((s) => parseFloat(s) || 0) };
    if (kernelId === "magnitude") return SOBEL_X;
    if (kernelId === "median") return FIXED.identity!;
    return FIXED[kernelId] ?? FIXED.identity!;
  }, [kernelId, sigma, custom]);

  const result = useMemo(() => {
    if (kernelId === "magnitude") {
      const gx = convolve(input, SOBEL_X, border);
      const gy = convolve(input, SOBEL_Y, border);
      const mag = new Float32Array(gx.length);
      const ang = new Float32Array(gx.length);
      for (let i = 0; i < gx.length; i++) {
        mag[i] = Math.hypot(gx[i], gy[i]);
        ang[i] = (((Math.atan2(gy[i], gx[i]) * 180) / Math.PI) % 180 + 180) % 180;
      }
      return { values: mag, gx, gy, ang };
    }
    if (kernelId === "median") return { values: median3(input, border), gx: null, gy: null, ang: null };
    return { values: convolve(input, kernel, border), gx: null, gy: null, ang: null };
  }, [input, kernel, kernelId, border]);

  const isMedian = kernelId === "median";
  const sum = kernel.data.reduce((a, b) => a + b, 0);
  const zeroSum = kernelId !== "magnitude" && !isMedian && Math.abs(sum) < 1e-6;
  const mode: ViewMode = kernelId === "magnitude" ? magView : zeroSum ? signedView : "gray";

  useEffect(() => {
    for (const cv of [inRef.current, splitInRef.current]) if (cv) paint(cv, input.w, input.h, input.data, "gray");
  }, [input, view]);

  useEffect(() => {
    for (const cv of [outRef.current, splitOutRef.current])
      if (cv) paint(cv, input.w, input.h, result.values, mode, result.ang ?? undefined);
  }, [input, result, mode, view]);

  const onFile = (file: File | undefined) => {
    if (!file) return;
    loadGrayImage(file, MAX_SIDE)
      .then((g) => {
        setUpload(g);
        setUploadError(null);
        setHover(null);
        setPinned(null);
      })
      .catch(() => setUploadError("Could not read that file. Try a JPEG or PNG photo."));
  };

  const pixelFrom = (e: ReactPointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * input.w);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * input.h);
    return x < 0 || y < 0 || x >= input.w || y >= input.h ? null : { x, y };
  };

  const onMove = (e: ReactPointerEvent<HTMLElement>) => {
    const p = pixelFrom(e);
    if (!p) setHover(null);
    else if (!hover || hover.x !== p.x || hover.y !== p.y) setHover(p);
  };

  const onDown = (e: ReactPointerEvent<HTMLElement>) => {
    const p = pixelFrom(e);
    setHover(p);
    if (p) setPinned(p);
  };

  const pick = (id: KernelId) => {
    if (id === "custom" && kernelId !== "custom" && kernel.size === 3) {
      setCustom(kernel.data.map((v) => String(round(v, 3))));
    }
    setKernelId(id);
  };

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setNoiseType(p.noiseType);
    setNoise(p.noise);
    setKernelId(p.kernel);
    if (p.kernel === "gaussian") setSigma(1);
  };

  const info = KERNELS.find((k) => k.id === kernelId)!;
  const r = (kernel.size - 1) / 2;
  const showKernel = kernelId === "magnitude" ? [SOBEL_X, SOBEL_Y] : [kernel];
  const focus = hover ?? pinned;

  // The window marker over the images, in percent of the image size.
  const markerFor = (p: { x: number; y: number } | null, color: string) =>
    p ? (
      <div
        className={`pointer-events-none absolute border ${color}`}
        style={{
          left: `${((p.x - r) / input.w) * 100}%`,
          top: `${((p.y - r) / input.h) * 100}%`,
          width: `${(kernel.size / input.w) * 100}%`,
          height: `${(kernel.size / input.h) * 100}%`,
        }}
        aria-hidden="true"
      />
    ) : null;

  const pointer = {
    onPointerMove: onMove,
    onPointerDown: onDown,
    onPointerLeave: () => setHover(null),
  };

  const imageBox = (label: string, ref: RefObject<HTMLCanvasElement | null>) => (
    <div className="min-w-0">
      <p className="mb-1 text-center text-xs text-foreground/60">{label}</p>
      <div
        className="relative cursor-crosshair touch-none overflow-hidden rounded-lg border border-border bg-black"
        style={{ aspectRatio: `${input.w} / ${input.h}` }}
        {...pointer}
      >
        <canvas
          ref={ref}
          width={input.w}
          height={input.h}
          className="block h-full w-full"
          style={{ imageRendering: "pixelated" }}
          aria-label={label}
        />
        {markerFor(pinned, "border-cyan-300")}
        {markerFor(hover, "border-amber-300")}
      </div>
    </div>
  );

  const splitBox = (
    <div className="min-w-0">
      <div className="mb-1 flex justify-between text-xs text-foreground/60">
        <span>Input</span>
        <span>Output</span>
      </div>
      <div
        className="relative mx-auto max-w-2xl cursor-crosshair touch-none overflow-hidden rounded-lg border border-border bg-black"
        style={{ aspectRatio: `${input.w} / ${input.h}` }}
        {...pointer}
        data-split-view
      >
        <canvas
          ref={splitOutRef}
          width={input.w}
          height={input.h}
          className="absolute inset-0 block h-full w-full"
          style={{ imageRendering: "pixelated" }}
          aria-label="Output"
        />
        <canvas
          ref={splitInRef}
          width={input.w}
          height={input.h}
          className="absolute inset-0 block h-full w-full"
          style={{ imageRendering: "pixelated", clipPath: `inset(0 ${(1 - split) * 100}% 0 0)` }}
          aria-label="Input"
        />
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-amber-300" style={{ left: `${split * 100}%` }} aria-hidden="true" />
        {markerFor(pinned, "border-cyan-300")}
        {markerFor(hover, "border-amber-300")}
      </div>
      <div className="mx-auto mt-2 max-w-2xl">
        <Slider
          label="Split: input on the left, output on the right"
          value={split}
          min={0}
          max={1}
          step={0.01}
          onChange={setSplit}
          format={(v) => `${Math.round(v * 100)} %`}
        />
      </div>
    </div>
  );

  const select = "rounded-md border border-border bg-soft px-2 py-1 text-xs";
  const focusOut = focus ? result.values[focus.y * input.w + focus.x] : 0;
  const numbersKernel = kernelId === "magnitude" ? null : isMedian ? { size: 3, data: Array(9).fill(0) } : kernel;

  return (
    <DemoFrame title={title} subtitle={subtitle}>
      <div data-demo="filter-playground">
        <div className="mb-3 flex flex-wrap items-center gap-1.5 text-sm">
          <span className="text-foreground/60">Kernel:</span>
          {KERNELS.map((k) => (
            <button
              key={k.id}
              onClick={() => pick(k.id)}
              data-kernel={k.id}
              className={`rounded-md px-2.5 py-1 text-xs ${
                kernelId === k.id ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>
        <div className="mb-4 flex flex-wrap items-center gap-1.5 text-sm">
          <span className="text-foreground/60">Try:</span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => applyPreset(p)}
              data-preset={p.label}
              className="rounded-md border border-border px-2.5 py-1 text-xs text-foreground/75 hover:bg-soft-strong"
            >
              {p.label}
            </button>
          ))}
          <label className="ml-auto flex items-center gap-2 text-xs">
            <span className="text-foreground/60">View:</span>
            <select value={view} onChange={(e) => setView(e.target.value as View)} className={select} data-view-select>
              <option value="side">side by side</option>
              <option value="split">split slider</option>
            </select>
          </label>
        </div>

        {view === "side" ? (
          <div className="grid gap-4 md:grid-cols-2">
            {imageBox(upload ? "Your photo (gray)" : "Input", inRef)}
            {imageBox("Output", outRef)}
          </div>
        ) : (
          splitBox
        )}

        <div className="mt-5 grid gap-5 lg:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center gap-2">
            {isMedian ? (
              <div className="flex max-w-[12rem] flex-col items-center gap-1 text-center">
                <p className="text-xs text-foreground/60">No kernel</p>
                <div className="grid grid-cols-3 gap-0.5 rounded-lg bg-inset p-1">
                  {Array.from({ length: 9 }, (_, i) => (
                    <div key={i} className="grid h-9 w-12 place-items-center rounded-sm bg-soft font-mono text-sm text-foreground/60">
                      ·
                    </div>
                  ))}
                </div>
                <p className="text-xs text-foreground/60">sort the 9 pixels, keep the 5th</p>
              </div>
            ) : (
              <div className="flex flex-wrap justify-center gap-3">
                {showKernel.map((k, i) => (
                  <KernelView
                    key={i}
                    kernel={k}
                    label={
                      kernelId === "magnitude"
                        ? i === 0
                          ? "Sobel x (Gx)"
                          : "Sobel y (Gy)"
                        : `Kernel ${k.size}×${k.size}`
                    }
                  />
                ))}
              </div>
            )}
            {kernelId === "custom" && (
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-inset p-1" aria-label="Custom kernel">
                {custom.map((v, i) => (
                  <input
                    key={i}
                    value={v}
                    inputMode="decimal"
                    onChange={(e) => {
                      const next = custom.slice();
                      next[i] = e.target.value;
                      setCustom(next);
                    }}
                    className="h-9 w-14 rounded bg-amber-300/15 text-center font-mono text-sm text-amber-200 outline-none focus:ring-2 focus:ring-amber-300"
                  />
                ))}
              </div>
            )}
            {kernelId !== "magnitude" && !isMedian && (
              <p className="text-xs text-foreground/60">
                Sum of the numbers: <span className="font-mono text-foreground">{round(sum, 3)}</span>
              </p>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <p className="text-sm text-foreground/80">{info.note}</p>
            {kernelId === "gaussian" && (
              <Slider
                label={`σ (spread of the bell), kernel ${kernel.size}×${kernel.size}`}
                value={sigma}
                min={0.5}
                max={3}
                step={0.1}
                onChange={setSigma}
                format={(v) => v.toFixed(1)}
              />
            )}
            <Slider
              label={noiseType === "salt" ? "Share of salt-and-pepper pixels" : "Noise added to the input (spread)"}
              value={noise}
              min={0}
              max={0.3}
              step={0.01}
              onChange={setNoise}
              format={(v) => (noiseType === "salt" ? `${Math.round(v * 100)} %` : v.toFixed(2))}
            />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <label className="flex items-center gap-2">
                <span className="text-foreground/60">Noise:</span>
                <select value={noiseType} onChange={(e) => setNoiseType(e.target.value as NoiseType)} className={select} data-noise-select>
                  <option value="gaussian">grainy (Gaussian)</option>
                  <option value="salt">salt and pepper</option>
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="text-foreground/60">Border:</span>
                <select value={border} onChange={(e) => setBorder(e.target.value as Border)} className={select}>
                  <option value="edge">copy the edge pixel</option>
                  <option value="zero">zero padding</option>
                </select>
              </label>
              {zeroSum && (
                <label className="flex items-center gap-2">
                  <span className="text-foreground/60">Show:</span>
                  <select
                    value={signedView}
                    onChange={(e) => setSignedView(e.target.value as "signed" | "abs")}
                    className={select}
                  >
                    <option value="signed">sign as colour (cyan +, pink −)</option>
                    <option value="abs">absolute value</option>
                  </select>
                </label>
              )}
              {kernelId === "magnitude" && (
                <label className="flex items-center gap-2">
                  <span className="text-foreground/60">Show:</span>
                  <select value={magView} onChange={(e) => setMagView(e.target.value as "abs" | "direction")} className={select}>
                    <option value="abs">strength only</option>
                    <option value="direction">strength + direction as colour</option>
                  </select>
                </label>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => fileRef.current?.click()}>Upload your own photo</Button>
              {upload && (
                <Button
                  onClick={() => {
                    setUpload(null);
                    setHover(null);
                    setPinned(null);
                  }}
                >
                  Back to the built-in image
                </Button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  onFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {uploadError && <span className="text-xs text-pink-300">{uploadError}</span>}
            </div>
          </div>
        </div>

        <div className="mt-4 min-h-[5.5rem] rounded-lg bg-inset px-3 py-2 text-xs text-foreground/80" data-numbers>
          {focus ? (
            <>
              <p className="mb-2 font-sans text-[11px] text-foreground/50">
                {hover ? "Hovered pixel (amber)." : "Pinned pixel (cyan)."} Click a pixel to pin it.
              </p>
              {numbersKernel ? (
                <NumbersPanel
                  x={focus.x}
                  y={focus.y}
                  window={windowAt(input, focus.x, focus.y, numbersKernel.size, border)}
                  kernel={numbersKernel}
                  output={focusOut}
                  median={isMedian}
                />
              ) : (
                <div className="flex flex-col gap-2 font-mono">
                  <p className="font-sans text-foreground/70">
                    Pixel ({focus.x}, {focus.y}): Sobel x and Sobel y run on the same window, then the two results are combined.
                  </p>
                  <div className="grid max-w-[9rem] grid-cols-3 gap-0.5">
                    {windowAt(input, focus.x, focus.y, 3, border).map((v, i) => (
                      <span key={i} className="rounded-sm bg-soft px-0.5 text-center text-[11px] leading-5 text-foreground">
                        {v.toFixed(2)}
                      </span>
                    ))}
                  </div>
                  <p className="font-sans">
                    Gx = <span className="font-mono text-foreground">{round(result.gx![focus.y * input.w + focus.x])}</span>, Gy ={" "}
                    <span className="font-mono text-foreground">{round(result.gy![focus.y * input.w + focus.x])}</span>
                  </p>
                  <p className="font-sans">
                    strength = √(Gx² + Gy²) = <span className="font-mono font-bold text-accent-2">{round(focusOut)}</span>, direction ={" "}
                    <span className="font-mono text-foreground">{Math.round(result.ang![focus.y * input.w + focus.x])}°</span>
                  </p>
                </div>
              )}
            </>
          ) : (
            <p className="font-sans text-foreground/60">
              Hover or click the image to see the input pixels under the kernel, the products and their sum. A click pins the pixel, so the numbers stay while you change the kernel.
            </p>
          )}
        </div>
      </div>
    </DemoFrame>
  );
}

