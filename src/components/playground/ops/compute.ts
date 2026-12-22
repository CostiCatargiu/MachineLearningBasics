// The "On a real image" part of every operation, the same code in the Web Worker (ops.worker.ts) and, as a
// fallback, on the page. Each job draws or reads its photo, shrinks it and returns the pictures to show.
import type { Img } from "../../demos/opencv/imgproc";
import { addSaltPepper, blank, boxBlur, equalizeHist, histogram, medianBlur, morphEx, otsu, resize, threshold, toGray } from "../../demos/opencv/imgproc";
import { seeded } from "../../demos/ui";
import { sampleImage } from "../imagelab/samples";
import type { SampleId } from "../imagelab/samples";
import type { PadMode } from "./grid";
import {
  GAUSS3,
  GAUSS5,
  convStrideF,
  cropF,
  directionImg,
  fAbs,
  fSigned,
  fToImg,
  filterF,
  gradients,
  gradientsWith,
  haarMap,
  harris,
  heat,
  hogCells,
  hysteresis,
  integral,
  lbpImage,
  nccMap,
  nms,
  peaks,
  poolF,
  rectSum,
  relu,
  toF,
  upscale,
  withBoxes,
} from "./imgops";
import type { F } from "./imgops";

/** Grey images of at most `maxSide` pixels, so every operation stays well under 150 ms. */
export function shrinkGray(img: Img, maxSide: number): Img {
  const g = toGray(img);
  const f = maxSide / Math.max(g.w, g.h);
  return f < 1 ? resize(g, f, "area") : g;
}

export function shrinkColor(img: Img, maxSide: number): Img {
  const f = maxSide / Math.max(img.w, img.h);
  return f < 1 ? resize(img, f, "area") : img;
}

/** Pads a float image by p on every side. */
export function padF(src: F, p: number, mode: PadMode): F {
  if (p === 0) return src;
  const W = src.w + 2 * p;
  const H = src.h + 2 * p;
  const out = new Float32Array(W * H);
  const r = (i: number, n: number) => {
    if (mode === "replicate") return Math.min(n - 1, Math.max(0, i));
    while (i < 0 || i >= n) i = i < 0 ? -i : 2 * n - 2 - i;
    return i;
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const yy = y - p;
      const xx = x - p;
      const inside = yy >= 0 && yy < src.h && xx >= 0 && xx < src.w;
      out[y * W + x] = inside ? src.data[yy * src.w + xx] : mode === "zero" ? 0 : src.data[r(yy, src.h) * src.w + r(xx, src.w)];
    }
  return { w: W, h: H, data: out };
}

/** A built-in sample (drawn where the job runs) or the user's photo with a number that names it. */
export type Src = { sample: SampleId } | { upload: number; img: Img };

export const srcKey = (s: Src) => ("sample" in s ? `s:${s.sample}` : `u:${s.upload}`);

type Jobs = {
  conv: { pad: number; padMode: PadMode; stride: number; k: number[]; signed: boolean };
  kernels: { k: number[]; passes: number; signed: boolean };
  gradient: { view: "mag" | "dir" | "gx" | "gy"; kx?: number[]; ky?: number[] };
  median: { amount: number };
  pooling: { factor: number; mode: "max2" | "avg2" | "max3" | "gap" | "conv2" };
  featuremaps: { kernels: number[][] };
  canny: { view: "blur" | "mag" | "thin" | "final"; low: number; high: number };
  harris: { share: number };
  hog: { cell: number };
  lbp: { bright: number };
  integral: { win: number };
  sliding: { tplAt: { x: number; y: number } | null; size: number; stride: number; thr: number; scale: number; tpl3?: number[] };
  histogram: object;
  threshold: { fixed: number | null };
  morphology: { k: number; mop: "erode" | "dilate" | "open" | "close" };
  resize: { scale: number; mode: "nearest" | "linear" };
};

export type Dones = {
  conv: { input: Img; out: Img };
  kernels: { input: Img; out: Img };
  gradient: { input: Img; out: Img };
  median: { noisy: Img; box: Img; med: Img };
  pooling: { inImg: Img; res: Img; fw: number; fh: number; gap: number };
  featuremaps: { input: Img; maps: { relu: Img; pool: Img; pw: number; ph: number }[] };
  canny: { input: Img; out: Img };
  harris: { input: Img; marked: Img; count: number };
  hog: { input: Img; ncx: number; ncy: number; lines: Float64Array };
  lbp: { input: Img; out: Img; hist: number[] };
  integral: { input: Img; haar: Img; win: number; hw: number; hh: number; S: Float64Array; total: number };
  sliding: { gw: number; gh: number; marked: Img; heat: Img; found: number; lw: number; lh: number; mw: number; mh: number; allWindows: number };
  histogram: { input: Img; eq: Img; hIn: number[]; hOut: number[] };
  threshold: { input: Img; out: Img; ot: number; t: number; hist: number[] };
  morphology: { bin: Img; out: Img };
  resize: { back: Img; areaBig: Img; sw: number; sh: number; aw: number; ah: number };
};

export type OpKind = keyof Jobs;
export type JobOf<K extends OpKind> = { op: K; src: Src } & Jobs[K];
export type OpsJob = { [K in OpKind]: JobOf<K> }[OpKind];
export type OpsDone = Dones[OpKind];

/** A short text that names a job, with the photo replaced by its name. */
export const jobKey = (job: OpsJob) => JSON.stringify(job, (k, v) => (k === "src" ? srcKey(v as Src) : v));

// ---------- a small cache of the slow steps (the drawn photo, its grey version, gradients, ...) ----------

const cache = new Map<string, unknown>();
/** Buffers held by the cache: a result must never hand them over (transfer would empty the cache). */
const cachedBuffers = new WeakSet<ArrayBufferLike>();

function walk(v: unknown, f: (a: ArrayBufferView) => void) {
  if (!v || typeof v !== "object") return;
  if (ArrayBuffer.isView(v)) return f(v);
  for (const x of Array.isArray(v) ? v : Object.values(v)) walk(x, f);
}

function memo<T>(key: string, make: () => T): T {
  if (cache.has(key)) {
    const v = cache.get(key) as T;
    cache.delete(key);
    cache.set(key, v);
    return v;
  }
  const v = make();
  cache.set(key, v);
  walk(v, (a) => cachedBuffers.add(a.buffer));
  if (cache.size > 40) cache.delete(cache.keys().next().value as string);
  return v;
}

/** A copy of every array of the result that the cache still holds, so the result owns all its buffers. */
function own<T>(v: T): T {
  if (!v || typeof v !== "object") return v;
  if (ArrayBuffer.isView(v)) return (cachedBuffers.has(v.buffer) ? (v as unknown as Uint8Array).slice() : v) as T;
  if (Array.isArray(v)) return v.map(own) as T;
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) out[k] = own(x);
  return out as T;
}

/** The buffers of a result, to transfer them instead of copying. */
export function transferables(done: OpsDone): ArrayBuffer[] {
  const s = new Set<ArrayBuffer>();
  walk(done, (a) => {
    if (a.buffer instanceof ArrayBuffer) s.add(a.buffer);
  });
  return [...s];
}

const source = (src: Src) => memo(`src:${srcKey(src)}`, () => ("sample" in src ? sampleImage(src.sample) : src.img));
const grayOf = (src: Src, side: number) => memo(`g:${srcKey(src)}:${side}`, () => shrinkGray(source(src), side));
const gradOf = (src: Src, side: number) => memo(`grad:${srcKey(src)}:${side}`, () => gradients(toF(grayOf(src, side))));

// ---------- the jobs ----------

function run(job: OpsJob): OpsDone {
  const { src } = job;
  switch (job.op) {
    case "conv": {
      const gray = grayOf(src, 200);
      const f = padF(toF(gray), job.pad, job.padMode);
      const r = convStrideF(f, job.k, 3, 0, job.stride);
      return { input: gray, out: job.signed ? fSigned(r, 1.6) : fToImg(r) };
    }
    case "kernels": {
      const gray = grayOf(src, 220);
      let f = toF(gray);
      for (let p = 0; p < job.passes; p++) f = filterF(f, job.k, 3);
      return { input: gray, out: job.signed ? fSigned(f, 2) : fToImg(f) };
    }
    case "gradient": {
      const gray = grayOf(src, 240);
      const g = job.kx && job.ky ? gradientsWith(toF(gray), job.kx, job.ky) : gradOf(src, 240);
      const v = job.view;
      return { input: gray, out: v === "mag" ? fAbs(g.mag, 1.8) : v === "dir" ? directionImg(g) : fSigned(v === "gx" ? g.gx : g.gy, 2) };
    }
    case "median": {
      const gray = grayOf(src, 220);
      const noisy = addSaltPepper(gray, job.amount / 100, seeded(7));
      return { noisy, box: boxBlur(noisy, 3), med: medianBlur(noisy, 3) };
    }
    case "pooling": {
      const fmap = gradOf(src, 240).mag;
      const { factor: f, mode } = job;
      let cur = fmap;
      const avg = mode === "avg2" || mode === "gap";
      for (let step = 1; step < f; step *= 2) {
        cur = mode === "conv2" ? convStrideF(cur, GAUSS3, 3, 1, 2) : mode === "max3" ? poolF(cur, 3, 2, "max") : poolF(cur, 2, 2, avg ? "avg" : "max");
      }
      const img = avg ? fAbs(cur, 1.8) : fAbs(cur, 1.2);
      let a = 0;
      for (const v of fmap.data) a += v;
      return { inImg: fAbs(fmap, 1.8), res: upscale(img, f), fw: fmap.w, fh: fmap.h, gap: a / fmap.data.length };
    }
    case "featuremaps": {
      const gray = grayOf(src, 200);
      const g = toF(gray);
      const maps = job.kernels.map((k) => {
        const c = filterF(g, k, 3);
        const r = relu(c);
        const p = poolF(r, 2, 2, "max");
        return { relu: fAbs(r, 1.6), pool: upscale(fAbs(p, 1.6), 2), pw: p.w, ph: p.h };
      });
      return { input: gray, maps };
    }
    case "canny": {
      const gray = grayOf(src, 260);
      const stages = memo(`canny:${srcKey(src)}`, () => {
        const blur = filterF(toF(gray), GAUSS5, 5);
        const g = gradients(blur);
        return { blur, g, thin: nms(g) };
      });
      const { view, low, high } = job;
      if (view === "blur") return { input: gray, out: fToImg(stages.blur) };
      if (view === "mag") return { input: gray, out: fAbs(stages.g.mag, 1.6) };
      if (view === "thin") return { input: gray, out: fAbs(stages.thin, 1.6) };
      const { cls, edge } = hysteresis(stages.thin, low, Math.max(low, high));
      const o = blank(gray.w, gray.h, 3);
      for (let i = 0; i < edge.length; i++) {
        if (edge[i]) o.data[3 * i] = o.data[3 * i + 1] = o.data[3 * i + 2] = 255;
        else if (cls[i] === 1) {
          o.data[3 * i] = 200;
          o.data[3 * i + 1] = 60;
          o.data[3 * i + 2] = 110;
        }
      }
      return { input: gray, out: o };
    }
    case "harris": {
      const gray = grayOf(src, 260);
      const resp = memo(`harris:${srcKey(src)}`, () => harris(toF(gray), 0.05));
      const pts = peaks(resp, job.share, 150);
      const marked = withBoxes(gray, pts.map((p) => ({ x: p.x - 2, y: p.y - 2, w: 5, h: 5, color: [255, 60, 200] as [number, number, number] })), 1);
      return { input: gray, marked, count: pts.length };
    }
    case "hog": {
      const gray = grayOf(src, 240);
      const cell = job.cell;
      const hog = hogCells(toF(gray), cell);
      // the usual HOG picture: in each cell, one line per bin at right angles to the gradient, as bright as the bin
      let m = 0;
      for (const v of hog.hist) m = Math.max(m, v);
      const lines: number[] = [];
      for (let cy = 0; cy < hog.ncy; cy++)
        for (let cx = 0; cx < hog.ncx; cx++)
          for (let b = 0; b < 9; b++) {
            const v = hog.hist[(cy * hog.ncx + cx) * 9 + b] / (m || 1);
            if (v < 0.04) continue;
            const ang = ((b * 20 + 10 + 90) * Math.PI) / 180;
            const r = cell * 0.48;
            const x = cx * cell + cell / 2;
            const y = cy * cell + cell / 2;
            lines.push(x - Math.cos(ang) * r, y - Math.sin(ang) * r, x + Math.cos(ang) * r, y + Math.sin(ang) * r, Math.min(1, v * 2.2));
          }
      return { input: gray, ncx: hog.ncx, ncy: hog.ncy, lines: Float64Array.from(lines) };
    }
    case "lbp": {
      const gray = grayOf(src, 220);
      const shifted: Img = { ...gray, data: gray.data.map((v) => Math.min(255, v + job.bright)) as Uint8ClampedArray };
      const lbp = lbpImage(shifted);
      return { input: shifted, out: lbp.img, hist: lbp.hist };
    }
    case "integral": {
      const gray = grayOf(src, 220);
      const w = job.win;
      const f = haarMap(gray, w, w);
      let lo = Infinity;
      let hi = -Infinity;
      for (const v of f.data) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
      const ii = memo(`ii:${srcKey(src)}`, () => integral(gray));
      return { input: gray, haar: heat({ ...f, data: f.data.map((v) => -v) }, -hi, -lo), win: w, hw: f.w, hh: f.h, S: ii.S, total: rectSum(ii, 0, 0, gray.w, gray.h) };
    }
    case "sliding": {
      const gray = grayOf(src, 240);
      const { size, stride, thr } = job;
      const s = SCALES[job.scale];
      const at = job.tplAt ?? { x: Math.round(gray.w * 0.18), y: Math.round(gray.h * 0.21) };
      const tx = Math.min(Math.max(0, at.x - size / 2), gray.w - size);
      const ty = Math.min(Math.max(0, at.y - size / 2), gray.h - size);
      // the photo's patch, or the 3 x 3 grid template enlarged to size x size (each number becomes a block)
      const t3 = job.tpl3;
      const tpl = t3
        ? { w: size, h: size, data: Float32Array.from({ length: size * size }, (_, i) => t3[Math.min(2, Math.floor(((i / size) | 0) * 3 / size)) * 3 + Math.min(2, Math.floor((i % size) * 3 / size))]) }
        : cropF(toF(gray), Math.round(tx), Math.round(ty), size, size);
      const level = s === 1 ? gray : memo(`level:${srcKey(src)}:${s}`, () => resize(gray, s, "area"));
      const map = nccMap(toF(level), tpl, stride);
      const found: { x: number; y: number; v: number }[] = [];
      const { w, h, data } = map;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const v = data[y * w + x];
          if (v < thr) continue;
          let best = true;
          for (let dy = -2; dy <= 2 && best; dy++)
            for (let dx = -2; dx <= 2; dx++) {
              const yy = y + dy;
              const xx = x + dx;
              if ((dy || dx) && yy >= 0 && yy < h && xx >= 0 && xx < w && data[yy * w + xx] > v) {
                best = false;
                break;
              }
            }
          if (best) found.push({ x: x * stride, y: y * stride, v });
        }
      const shown = found.slice(0, 60);
      const k = 1 / s;
      const boxes = shown.map((f) => ({ x: Math.round(f.x * k), y: Math.round(f.y * k), w: Math.round(size * k), h: Math.round(size * k), color: [34, 230, 120] as [number, number, number] }));
      const marked = withBoxes(gray, t3 ? boxes : [...boxes, { x: Math.round(tx), y: Math.round(ty), w: size, h: size, color: [255, 180, 0] }], 1);
      const allWindows = SCALES.reduce((a, sc) => {
        const lw = Math.max(1, Math.round(gray.w * sc));
        const lh = Math.max(1, Math.round(gray.h * sc));
        return a + Math.max(0, Math.floor((lw - size) / stride) + 1) * Math.max(0, Math.floor((lh - size) / stride) + 1);
      }, 0);
      return { gw: gray.w, gh: gray.h, marked, heat: upscale(heat(map, 0, 1), stride), found: shown.length, lw: level.w, lh: level.h, mw: map.w, mh: map.h, allWindows };
    }
    case "histogram": {
      const gray = grayOf(src, 260);
      const eq = equalizeHist(gray);
      return { input: gray, eq, hIn: Array.from(histogram(gray)), hOut: Array.from(histogram(eq)) };
    }
    case "threshold": {
      const gray = grayOf(src, 260);
      const ot = memo(`otsu:${srcKey(src)}:260`, () => otsu(gray));
      const t = job.fixed ?? ot;
      return { input: gray, out: threshold(gray, t), ot, t, hist: Array.from(histogram(gray)) };
    }
    case "morphology": {
      const gray = grayOf(src, 240);
      const bin = memo(`bin:${srcKey(src)}:240`, () => threshold(gray, otsu(gray)));
      return { bin, out: morphEx(bin, "ellipse", job.k, job.mop) };
    }
    case "resize": {
      const color = memo(`c:${srcKey(src)}:300`, () => shrinkColor(source(src), 300));
      const { scale, mode } = job;
      const up = Math.max(1, Math.round(1 / scale));
      const small = resize(color, scale, mode);
      const area = resize(color, scale, "area");
      return { back: upscale(small, up), areaBig: upscale(area, up), sw: small.w, sh: small.h, aw: area.w, ah: area.h };
    }
  }
}

/** The pyramid levels of the sliding-window search. */
export const SCALES = [1, 0.75, 0.5];

export function compute(job: OpsJob): OpsDone {
  return own(run(job));
}
