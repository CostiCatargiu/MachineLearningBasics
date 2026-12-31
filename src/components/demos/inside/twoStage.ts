// Two small detectors with the same backbone, trained on the same pictures: one stage and two stages.
// Trained and tested with PyTorch by scripts/train-one-vs-two.py; the weights are stored as 8-bit integers.
import { asset } from "@/lib/site";
import { conv, silu } from "./conv";
import type { ConvShape } from "./conv";
import { colourBackground, iou, nms, readCells } from "./shapes";
import type { Box, Det, Kind, Rng, Shape } from "./shapes";

export const SIDE = 96;
export const STRIDE = 8;
export const GRID = 12;
export const ROI = 5;

type Layer = { w: Float32Array; b: Float32Array };
export type NetId = "one" | "two" | "wide";
export type Row = { iou: number[]; size: number[][]; crowd: number[][]; keep?: number[][]; looks?: number[]; on?: number; positive?: number };
export type Pair = { one: Layer[]; two: Layer[]; results: Record<NetId, Row[]>; weights: Record<NetId, number>; cells: number };
type Stored = { w: string; s: number[]; b: number[] };

const unpack = (l: Stored): Layer => {
  const bin = atob(l.w);
  const per = bin.length / l.s.length;
  return { b: Float32Array.from(l.b), w: Float32Array.from({ length: bin.length }, (_, i) => ((bin.charCodeAt(i) << 24) >> 24) * l.s[Math.floor(i / per)]) };
};

let cached: Promise<Pair> | null = null;
export function loadPair(): Promise<Pair> {
  cached ??= fetch(asset("/models/one-vs-two.json"))
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<{ nets: Record<NetId, Stored[]>; results: Record<NetId, Row[]>; weights: Record<NetId, number>; cells: number }>;
    })
    .then((f) => ({ one: f.nets.one.map(unpack), two: f.nets.two.map(unpack), results: f.results, weights: f.weights, cells: f.cells }))
    .catch((e) => {
      cached = null;
      throw e;
    });
  return cached;
}

const BODY: ConvShape[] = [
  { in: 3, out: 12, k: 7, s: 2 },
  { in: 12, out: 24, k: 3, s: 2 },
  { in: 24, out: 40, k: 3, s: 2 },
  { in: 40, out: 40, k: 3, s: 1 },
];
const work = (c: ConvShape, m: number) => c.in * c.out * c.k * c.k * m * m;
/** Multiplications of each part. */
export const WORK = {
  body: work(BODY[0], 48) + work(BODY[1], 24) + work(BODY[2], 12) + work(BODY[3], 12),
  headOne: 40 * 8 * 144,
  headTwo: 40 * 5 * 144,
  each: 64 * 32 * 9 * 9 + 288 * 48 + 48 * 8,
};

/** The maps the second stage reads: after layer 2 (24 maps of 24 × 24) and after layer 4 (40 maps of 12 × 12). */
export type Maps = { fine: Float32Array; deep: Float32Array };
export function backbone(net: Layer[], img: Float32Array): Maps {
  let x: Float32Array = Float32Array.from(img, (v) => v - 0.5);
  let n = SIDE;
  let fine = x;
  for (let i = 0; i < 4; i++) {
    x = silu(conv(x, n, BODY[i], net[i].w, net[i].b));
    n /= BODY[i].s;
    if (i === 1) fine = x;
  }
  return { fine, deep: x };
}

/** One stage: the answers of all 144 cells. */
export const oneStage = (net: Layer[], maps: Maps): Det[] => readCells(conv(maps.deep, GRID, { in: 40, out: 8, k: 1, s: 1 }, net[4].w, net[4].b), GRID, STRIDE);

export type Proposal = Box & { score: number; cell: number };
/** Stage one of two: the best boxes that may hold an object, without a class. Boxes with an IoU above 0.7 are merged. */
export function propose(net: Layer[], maps: Maps, keep: number): Proposal[] {
  const out = conv(maps.deep, GRID, { in: 40, out: 5, k: 1, s: 1 }, net[4].w, net[4].b);
  const n = GRID * GRID;
  const clip = (v: number) => Math.min(SIDE, Math.max(0, v));
  const all: Proposal[] = [];
  for (let i = 0; i < n; i++) {
    const d = (j: number) => Math.exp(Math.min(4, Math.max(-4, out[(1 + j) * n + i]))) * STRIDE;
    const cx = ((i % GRID) + 0.5) * STRIDE;
    const cy = (Math.floor(i / GRID) + 0.5) * STRIDE;
    const b = { x1: clip(cx - d(0)), y1: clip(cy - d(1)), x2: clip(cx + d(2)), y2: clip(cy + d(3)), score: 1 / (1 + Math.exp(-out[i])), cell: i };
    if (b.x2 - b.x1 > 1 && b.y2 - b.y1 > 1) all.push(b);
  }
  const chosen: Proposal[] = [];
  for (const b of all.sort((p, q) => q.score - p.score)) {
    if (chosen.length >= keep) break;
    if (!chosen.some((k) => iou(k, b) > 0.7)) chosen.push(b);
  }
  return chosen;
}

/** RoIAlign with 2 × 2 sample points per bin, like torchvision's roi_align(aligned=True, sampling_ratio=2). */
export function roiAlign(map: Float32Array, channels: number, n: number, stride: number, b: Box, size = ROI): Float32Array {
  const out = new Float32Array(channels * size * size);
  const bw = (b.x2 - b.x1) / stride / size;
  const bh = (b.y2 - b.y1) / stride / size;
  const at = (v: number): [number, number, number] | null => {
    if (v < -1 || v > n) return null;
    const c = Math.max(0, v);
    const lo = Math.floor(c);
    return lo >= n - 1 ? [n - 1, n - 1, 0] : [lo, lo + 1, c - lo];
  };
  for (let r = 0; r < size; r++) {
    for (let q = 0; q < size; q++) {
      for (let s = 0; s < 4; s++) {
        const y = at(b.y1 / stride - 0.5 + (r + ((s >> 1) + 0.5) / 2) * bh);
        const x = at(b.x1 / stride - 0.5 + (q + ((s & 1) + 0.5) / 2) * bw);
        if (!y || !x) continue;
        for (let c = 0; c < channels; c++) {
          const o = c * n * n;
          const top = map[o + y[0] * n + x[0]] * (1 - x[2]) + map[o + y[0] * n + x[1]] * x[2];
          const low = map[o + y[1] * n + x[0]] * (1 - x[2]) + map[o + y[1] * n + x[1]] * x[2];
          out[(c * size + r) * size + q] += (top * (1 - y[2]) + low * y[2]) / 4;
        }
      }
    }
  }
  return out;
}

const dense = (x: Float32Array, l: Layer) => {
  const y = Float32Array.from(l.b);
  for (let o = 0, k = 0; o < y.length; o++) {
    let sum = y[o];
    for (let i = 0; i < x.length; i++, k++) sum += x[i] * l.w[k];
    y[o] = sum;
  }
  return y;
};

export type Second = { crop: Float32Array; p: number[]; box: Box };
/** Stage two: one box in, the probabilities of background and the three classes and a corrected box out. */
export function secondLook(net: Layer[], maps: Maps, b: Box): Second {
  const crop = new Float32Array(64 * ROI * ROI);
  crop.set(roiAlign(maps.fine, 24, 24, 4, b));
  crop.set(roiAlign(maps.deep, 40, GRID, STRIDE, b), 24 * ROI * ROI);
  // a 3 x 3 convolution without padding: 9 places, each one a window of 64 x 9 values
  const inner = new Float32Array(32 * 9);
  const window = new Float32Array(64 * 9);
  for (let at = 0; at < 9; at++) {
    for (let c = 0, k = 0; c < 64; c++) for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) window[k++] = crop[(c * ROI + Math.floor(at / 3) + r) * ROI + (at % 3) + q];
    const y = dense(window, net[5]);
    for (let c = 0; c < 32; c++) inner[c * 9 + at] = y[c];
  }
  const out = dense(silu(dense(silu(inner), net[6])), net[7]);
  const e = [0, 1, 2, 3].map((i) => Math.exp(out[i]));
  const sum = e.reduce((a, v) => a + v, 0);
  const w = b.x2 - b.x1;
  const h = b.y2 - b.y1;
  const x = (b.x1 + b.x2) / 2 + out[4] * w * 0.2;
  const y = (b.y1 + b.y2) / 2 + out[5] * h * 0.2;
  const grow = (v: number) => Math.exp(Math.min(2, Math.max(-2, v * 0.2)));
  const W = w * grow(out[6]);
  const H = h * grow(out[7]);
  return { crop, p: e.map((v) => v / sum), box: { x1: x - W / 2, y1: y - H / 2, x2: x + W / 2, y2: y + H / 2 } };
}

/** The second stage on all proposals, and the final boxes. */
export function twoStage(net: Layer[], maps: Maps, proposals: Proposal[], minScore: number) {
  const looks = proposals.map((b) => secondLook(net, maps, b));
  const dets = looks.map((l, i): Det => {
    const kind = [0, 1, 2].reduce((a, k) => (l.p[k + 1] > l.p[a + 1] ? k : a), 0) as Kind;
    return { ...l.box, kind, score: l.p[kind + 1], cell: proposals[i].cell };
  });
  return { looks, dets, final: nms(dets, minScore) };
}

/** A picture with n coloured shapes, drawn like the training pictures. sizes: smallest and largest half size. */
export function busyScene(r: Rng, n: number, sizes: [number, number][] = [[2.5, 4.5], [4.5, 9], [9, 18]]): { shapes: Shape[]; bg: Float32Array } {
  const bg = colourBackground(r, SIDE);
  const shapes: Shape[] = [];
  const m = SIDE * SIDE;
  for (let tries = 0; shapes.length < n && tries < 150; tries++) {
    const [lo, hi] = sizes[Math.floor(r() * sizes.length)];
    const size = lo + (hi - lo) * r();
    const x = size + 1 + r() * (SIDE - 2 * size - 2);
    const y = size + 1 + r() * (SIDE - 2 * size - 2);
    if (shapes.some((s) => Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) < (s.r + size) * 0.8)) continue;
    const at = Math.floor(y) * SIDE + Math.floor(x);
    let color: [number, number, number] = [r(), r(), r()];
    for (let k = 0; k < 20 && Math.abs(color[0] - bg[at]) + Math.abs(color[1] - bg[m + at]) + Math.abs(color[2] - bg[2 * m + at]) < 0.7; k++) color = [r(), r(), r()];
    shapes.push({ kind: Math.floor(r() * 3) as Kind, x, y, r: size, color });
  }
  return { shapes, bg };
}
