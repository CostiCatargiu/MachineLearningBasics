"use client";

import { asset } from "@/lib/site";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import { LAPLACIAN, SOBEL_X, SOBEL_Y, convolve, loadGrayImage, makePersonScene, paint, scale } from "./vision/image";
import type { Gray } from "./vision/image";
import { PixelMap } from "./digit/PixelMap";
import { parseModel } from "./digit/model";
import type { ModelJson } from "./digit/model";

const BINS = 9;
const BIN_DEG = 180 / BINS;
const GLYPH_SCALE = 4; // canvas pixels per image pixel in the HOG picture
const EPS = 1; // keeps nearly empty cells from being blown up by the normalization
const MAX_SIDE = 160;

type Hog = { ncx: number; ncy: number; hist: Float32Array; max: number };

function computeHog(img: Gray, cell: number, normalize: boolean): Hog {
  const gx = convolve(img, SOBEL_X, "edge");
  const gy = convolve(img, SOBEL_Y, "edge");
  const ncx = Math.max(1, Math.floor(img.w / cell));
  const ncy = Math.max(1, Math.floor(img.h / cell));
  const hist = new Float32Array(ncx * ncy * BINS);
  for (let y = 0; y < Math.min(img.h, ncy * cell); y++) {
    const cy = Math.floor(y / cell);
    for (let x = 0; x < Math.min(img.w, ncx * cell); x++) {
      const i = y * img.w + x;
      const mag = Math.hypot(gx[i], gy[i]);
      if (mag === 0) continue;
      const deg = (((Math.atan2(gy[i], gx[i]) * 180) / Math.PI) % 180 + 180) % 180;
      const bin = Math.min(BINS - 1, Math.floor(deg / BIN_DEG));
      hist[(cy * ncx + Math.floor(x / cell)) * BINS + bin] += mag;
    }
  }
  if (normalize) {
    for (let c = 0; c < ncx * ncy; c++) {
      let s = EPS * EPS;
      for (let b = 0; b < BINS; b++) s += hist[c * BINS + b] ** 2;
      const n = Math.sqrt(s);
      for (let b = 0; b < BINS; b++) hist[c * BINS + b] /= n;
    }
  }
  let max = 0;
  for (let i = 0; i < hist.length; i++) max = Math.max(max, hist[i]);
  return { ncx, ncy, hist, max };
}

/** A Gabor kernel: a cosine wave under a Gaussian bell, tilted by theta. */
function gabor(size: number, thetaDeg: number, sigma: number, lambda: number): Float32Array {
  const r = (size - 1) / 2;
  const t = (thetaDeg * Math.PI) / 180;
  const out = new Float32Array(size * size);
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const xr = x * Math.cos(t) + y * Math.sin(t);
      const yr = -x * Math.sin(t) + y * Math.cos(t);
      out[(y + r) * size + x + r] =
        Math.exp(-(xr * xr + 0.5 * yr * yr) / (2 * sigma * sigma)) * Math.cos((2 * Math.PI * xr) / lambda);
    }
  }
  return out;
}

const HANDCRAFTED: { name: string; data: Float32Array; size: number }[] = [
  { name: "Sobel x", data: Float32Array.from(SOBEL_X.data), size: 3 },
  { name: "Sobel y", data: Float32Array.from(SOBEL_Y.data), size: 3 },
  { name: "Laplacian", data: Float32Array.from(LAPLACIAN.data), size: 3 },
  { name: "Gabor 0°", data: gabor(7, 0, 1.6, 4), size: 7 },
  { name: "Gabor 45°", data: gabor(7, 45, 1.6, 4), size: 7 },
  { name: "Gabor 90°", data: gabor(7, 90, 1.6, 4), size: 7 },
];

function cellOf(e: ReactMouseEvent<HTMLElement>, img: Gray) {
  const rect = e.currentTarget.getBoundingClientRect();
  const x = Math.floor(((e.clientX - rect.left) / rect.width) * img.w);
  const y = Math.floor(((e.clientY - rect.top) / rect.height) * img.h);
  return { x: Math.min(img.w - 1, Math.max(0, x)), y: Math.min(img.h - 1, Math.max(0, y)) };
}

export function HogDemo({
  title = "HOG: histograms of oriented gradients",
  subtitle = "The image is cut into square cells. In each cell, every pixel votes for its gradient direction, with a vote as large as its gradient strength. Click a cell to see its 9 votes as a histogram.",
  showLearned = true,
}: {
  title?: string;
  subtitle?: string;
  showLearned?: boolean;
}) {
  const [upload, setUpload] = useState<Gray | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [cell, setCell] = useState(8);
  const [lighting, setLighting] = useState(1);
  const [normalize, setNormalize] = useState(false);
  const [sel, setSel] = useState({ x: 44, y: 84 });
  const [learned, setLearned] = useState<Float32Array | null>(null);
  const [learnedStatus, setLearnedStatus] = useState<"loading" | "ready" | "error">("loading");

  const imgRef = useRef<HTMLCanvasElement>(null);
  const glyphRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const base = useMemo(() => upload ?? makePersonScene(), [upload]);
  const img = useMemo(() => scale(base, lighting), [base, lighting]);
  const hog = useMemo(() => computeHog(img, cell, normalize), [img, cell, normalize]);

  const scx = Math.min(hog.ncx - 1, Math.floor(sel.x / cell));
  const scy = Math.min(hog.ncy - 1, Math.floor(sel.y / cell));
  const selHist = Array.from(hog.hist.slice((scy * hog.ncx + scx) * BINS, (scy * hog.ncx + scx + 1) * BINS));

  useEffect(() => {
    if (!showLearned) return;
    let alive = true;
    fetch(asset("/models/mnist-cnn.json"))
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<ModelJson>;
      })
      .then((json) => {
        if (!alive) return;
        setLearned(parseModel(json).conv1W);
        setLearnedStatus("ready");
      })
      .catch(() => {
        if (alive) setLearnedStatus("error");
      });
    return () => {
      alive = false;
    };
  }, [showLearned]);

  useEffect(() => {
    if (imgRef.current) paint(imgRef.current, img.w, img.h, img.data, "gray");
  }, [img]);

  useEffect(() => {
    const cv = glyphRef.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const S = GLYPH_SCALE;
    cv.width = img.w * S;
    cv.height = img.h * S;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, cv.width, cv.height);
    // faint cell grid
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let cx = 0; cx <= hog.ncx; cx++) {
      ctx.moveTo(cx * cell * S + 0.5, 0);
      ctx.lineTo(cx * cell * S + 0.5, hog.ncy * cell * S);
    }
    for (let cy = 0; cy <= hog.ncy; cy++) {
      ctx.moveTo(0, cy * cell * S + 0.5);
      ctx.lineTo(hog.ncx * cell * S, cy * cell * S + 0.5);
    }
    ctx.stroke();
    // one line per orientation bin, drawn along the edge (at right angles to the gradient)
    const inv = hog.max > 0 ? 1 / hog.max : 0;
    const half = cell * S * 0.45;
    ctx.lineWidth = Math.max(1.5, S * 0.5);
    ctx.lineCap = "round";
    for (let cy = 0; cy < hog.ncy; cy++) {
      for (let cx = 0; cx < hog.ncx; cx++) {
        const mx = (cx + 0.5) * cell * S;
        const my = (cy + 0.5) * cell * S;
        for (let b = 0; b < BINS; b++) {
          const v = hog.hist[(cy * hog.ncx + cx) * BINS + b] * inv;
          if (v < 0.03) continue;
          const t = ((b + 0.5) * BIN_DEG * Math.PI) / 180;
          const ex = -Math.sin(t) * half;
          const ey = Math.cos(t) * half;
          ctx.strokeStyle = `rgba(255,255,255,${Math.min(1, Math.sqrt(v)).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(mx - ex, my - ey);
          ctx.lineTo(mx + ex, my + ey);
          ctx.stroke();
        }
      }
    }
    // selected cell
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2;
    ctx.strokeRect(scx * cell * S + 1, scy * cell * S + 1, cell * S - 2, cell * S - 2);
  }, [img, hog, cell, scx, scy]);

  const onFile = (file: File | undefined) => {
    if (!file) return;
    loadGrayImage(file, MAX_SIDE)
      .then((g) => {
        setUpload(g);
        setUploadError(null);
        setSel({ x: Math.floor(g.w / 2), y: Math.floor(g.h / 2) });
      })
      .catch(() => setUploadError("Could not read that file. Try a JPEG or PNG photo."));
  };

  const selMax = Math.max(...selHist);
  const total = selHist.reduce((a, b) => a + b, 0);
  const strongest = selMax > 0 ? selHist.indexOf(selMax) : -1;
  // Strong cells fill the chart; weak cells (below 10% of the strongest bin anywhere) stay visibly short.
  const barScale = Math.max(selMax, 0.1 * hog.max);

  // Bar chart geometry
  const W = 360;
  const H = 190;
  const left = 8;
  const top = 18;
  const barArea = 110;
  const slot = (W - 2 * left) / BINS;

  return (
    <DemoFrame title={title} subtitle={subtitle}>
      <div data-demo="hog">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <p className="mb-1 text-center text-xs text-foreground/60">Image with cells of {cell} × {cell} pixels</p>
            <div
              className="relative mx-auto max-w-[220px] cursor-pointer overflow-hidden rounded-lg border border-border bg-black"
              style={{ aspectRatio: `${img.w} / ${img.h}` }}
              onClick={(e) => setSel(cellOf(e, img))}
              data-hog-image
            >
              <canvas
                ref={imgRef}
                width={img.w}
                height={img.h}
                className="block h-full w-full"
                style={{ imageRendering: "pixelated" }}
                aria-label="Input image"
              />
              <svg
                viewBox={`0 0 ${img.w} ${img.h}`}
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                {Array.from({ length: hog.ncx + 1 }, (_, i) => (
                  <line
                    key={`v${i}`}
                    x1={i * cell}
                    x2={i * cell}
                    y1={0}
                    y2={hog.ncy * cell}
                    stroke="rgba(120,140,255,0.35)"
                    strokeWidth={0.4}
                  />
                ))}
                {Array.from({ length: hog.ncy + 1 }, (_, i) => (
                  <line
                    key={`h${i}`}
                    y1={i * cell}
                    y2={i * cell}
                    x1={0}
                    x2={hog.ncx * cell}
                    stroke="rgba(120,140,255,0.35)"
                    strokeWidth={0.4}
                  />
                ))}
                <rect
                  x={scx * cell + 0.5}
                  y={scy * cell + 0.5}
                  width={cell - 1}
                  height={cell - 1}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth={1}
                />
              </svg>
            </div>
          </div>

          <div className="min-w-0">
            <p className="mb-1 text-center text-xs text-foreground/60">HOG picture: one line per direction</p>
            <div
              className="mx-auto max-w-[220px] cursor-pointer overflow-hidden rounded-lg border border-border bg-black"
              style={{ aspectRatio: `${img.w} / ${img.h}` }}
              onClick={(e) => setSel(cellOf(e, img))}
              data-hog-glyphs
            >
              <canvas ref={glyphRef} className="block h-full w-full" aria-label="HOG picture" />
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-[1.25fr_1fr]">
          <div className="min-w-0">
            <p className="mb-1 text-xs text-foreground/60">
              Histogram of cell ({scx}, {scy}){normalize ? ", normalized" : ""}
            </p>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-lg bg-inset text-foreground" data-hog-histogram>
              <line x1={left} x2={W - left} y1={top + barArea} y2={top + barArea} stroke="currentColor" strokeOpacity={0.3} />
              {selHist.map((v, b) => {
                const hgt = barScale > 0 ? (v / barScale) * barArea : 0;
                const cx = left + slot * (b + 0.5);
                const t = ((b + 0.5) * BIN_DEG * Math.PI) / 180;
                const ex = -Math.sin(t) * 9;
                const ey = Math.cos(t) * 9;
                return (
                  <g key={b}>
                    <rect
                      x={left + slot * b + 4}
                      y={top + barArea - hgt}
                      width={slot - 8}
                      height={hgt}
                      rx={2}
                      className={b === strongest ? "fill-accent-2" : "fill-accent"}
                    />
                    <text
                      x={cx}
                      y={top + barArea - hgt - 4}
                      textAnchor="middle"
                      fontSize={10}
                      fill="currentColor"
                      fillOpacity={0.75}
                    >
                      {v >= 10 ? Math.round(v) : v.toFixed(v === 0 ? 0 : normalize ? 2 : 1)}
                    </text>
                    <text x={cx} y={top + barArea + 14} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.7}>
                      {b * BIN_DEG}°
                    </text>
                    <line
                      x1={cx - ex}
                      y1={top + barArea + 34 - ey}
                      x2={cx + ex}
                      y2={top + barArea + 34 + ey}
                      stroke="currentColor"
                      strokeOpacity={0.8}
                      strokeWidth={2}
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}
              <text x={W / 2} y={H - 6} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.6}>
                gradient direction (bin start), and the edge it belongs to
              </text>
            </svg>
            <p className="mt-2 text-xs text-foreground/60">
              {total > 0
                ? `Sum of votes: ${total >= 10 ? Math.round(total) : total.toFixed(2)}. The tallest bar is the ${strongest * BIN_DEG}° to ${(strongest + 1) * BIN_DEG}° bin.${selMax < 0.1 * hog.max ? " The votes of this cell are weak, so its bars stay short." : ""}`
                : "This cell is flat: no gradients, so every bar is 0."}
            </p>
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <Slider
              label="Cell size (pixels)"
              value={cell}
              min={6}
              max={16}
              step={1}
              onChange={setCell}
              format={(v) => `${v} × ${v}`}
            />
            <Slider
              label="Lighting (multiplies every pixel)"
              value={lighting}
              min={0.2}
              max={1}
              step={0.05}
              onChange={setLighting}
            />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={normalize} onChange={(e) => setNormalize(e.target.checked)} />
              <span className="text-foreground/80">Normalize each cell (divide by its length)</span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => fileRef.current?.click()}>Upload a photo</Button>
              {upload && <Button onClick={() => setUpload(null)}>Back to the built-in image</Button>}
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

        {showLearned && learnedStatus !== "error" && (
          <div className="mt-6 rounded-xl bg-inset p-4" data-hog-compare>
            <p className="text-sm font-semibold">Handcrafted vs learned filters</p>
            <p className="mt-0.5 text-xs text-foreground/60">
              Cyan weights are positive, pink are negative. Left: kernels that people designed. Right: the 8 first-layer
              kernels (5 × 5) of the digit network from lesson 14, found by training on handwritten digits.
            </p>
            <div className="mt-3 grid gap-5 md:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-medium text-foreground/70">Handcrafted</p>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-6 md:grid-cols-3">
                  {HANDCRAFTED.map((k) => (
                    <div key={k.name} className="flex flex-col items-center gap-1">
                      <PixelMap data={k.data} w={k.size} h={k.size} mode="diverging" size={56} title={k.name} className="border border-border bg-soft" />
                      <span className="text-[11px] text-foreground/60">{k.name}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-medium text-foreground/70">Learned by the CNN</p>
                <div className="grid grid-cols-4 gap-3">
                  {Array.from({ length: 8 }, (_, f) => (
                    <div key={f} className="flex flex-col items-center gap-1">
                      <PixelMap
                        data={learned}
                        offset={f * 25}
                        w={5}
                        h={5}
                        mode="diverging"
                        size={56}
                        title={`Learned filter ${f + 1}`}
                        className="border border-border bg-soft"
                      />
                      <span className="text-[11px] text-foreground/60">filter {f + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-3 text-xs text-foreground/60">
              {learnedStatus === "loading"
                ? "Loading the trained network..."
                : "Nobody told the network to look for edges. Several of its filters still came out as edge detectors: one side positive, the other negative, like Sobel. Others are noisier, because this network is small and only ever saw digits."}
            </p>
          </div>
        )}
      </div>
    </DemoFrame>
  );
}
