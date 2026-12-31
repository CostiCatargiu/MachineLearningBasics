// A tiny YOLO that trains from random numbers in the browser. Every slope is written out by hand.
import { conv, convBack, silu, siluBack } from "./conv";
import type { ConvShape } from "./conv";
import { boxOf, greyScene, iou, nms, normal, readCells } from "./shapes";
import type { Det, Rng, Shape } from "./shapes";

export const SIDE = 48;
export const STRIDE = 8;
export const GRID = SIDE / STRIDE;
export const LAYERS: ConvShape[] = [
  { in: 1, out: 8, k: 5, s: 2 },
  { in: 8, out: 16, k: 5, s: 2 },
  { in: 16, out: 32, k: 3, s: 2 },
  { in: 32, out: 8, k: 1, s: 1 },
];
export const WEIGHTS = LAYERS.reduce((a, l) => a + l.in * l.out * l.k * l.k + l.out, 0);
const RATE = 0.006;
/** Weight decay as in AdamW: weights that are not needed fade away, so the filters become smooth. */
const DECAY = 0.4;

export type Losses = { obj: number; cls: number; box: number };
export type Assign = "one" | "some";
export type Passed = { maps: Float32Array[]; out: Float32Array };

const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));
/** Cross-entropy of a yes-or-no answer given as a raw score, without overflow. */
const bce = (s: number, t: number) => Math.max(s, 0) - s * t + Math.log1p(Math.exp(-Math.abs(s)));

/** For each cell: the shape it must find, or -1 for background. */
export function assign(shapes: Shape[], how: Assign, grid = GRID, stride = STRIDE): Int8Array {
  const t = new Int8Array(grid * grid).fill(-1);
  const order = shapes.map((_, i) => i).sort((a, b) => shapes[b].r - shapes[a].r);
  if (how === "some") {
    for (const j of order) {
      const s = shapes[j];
      const reach = Math.min(0.9 * s.r, stride);
      for (let i = 0; i < t.length; i++) {
        if (Math.abs(((i % grid) + 0.5) * stride - s.x) < reach && Math.abs((Math.floor(i / grid) + 0.5) * stride - s.y) < reach) t[i] = j;
      }
    }
  }
  for (const j of order) t[Math.min(grid - 1, Math.floor(shapes[j].y / stride)) * grid + Math.min(grid - 1, Math.floor(shapes[j].x / stride))] = j;
  return t;
}

/** The three losses of one picture, and the slopes of the network's output. weight = 1 / positives of the batch. */
export function lossOf(out: Float32Array, shapes: Shape[], target: Int8Array, weight: number, slopes: Float32Array): Losses {
  const n = GRID * GRID;
  const l = { obj: 0, cls: 0, box: 0 };
  for (let i = 0; i < n; i++) {
    const j = target[i];
    const yes = j >= 0 ? 1 : 0;
    l.obj += bce(out[i], yes) * weight;
    slopes[i] = (sigmoid(out[i]) - yes) * weight;
    if (j < 0) continue;
    const s = shapes[j];
    for (let k = 0; k < 3; k++) {
      const q = (1 + k) * n + i;
      const t = s.kind === k ? 1 : 0;
      l.cls += bce(out[q], t) * weight;
      slopes[q] = (sigmoid(out[q]) - t) * weight;
    }
    // the box: 1 - IoU of the predicted and the true distances from the cell's centre
    const cx = ((i % GRID) + 0.5) * STRIDE;
    const cy = (Math.floor(i / GRID) + 0.5) * STRIDE;
    const b = boxOf(s);
    const t = [cx - b.x1, cy - b.y1, b.x2 - cx, b.y2 - cy];
    const raw = [0, 1, 2, 3].map((k) => out[(4 + k) * n + i]);
    const d = raw.map((v) => Math.exp(Math.min(4, Math.max(-4, v))) * STRIDE);
    const w = Math.min(d[0], t[0]) + Math.min(d[2], t[2]);
    const h = Math.min(d[1], t[1]) + Math.min(d[3], t[3]);
    const inter = Math.max(0, w) * Math.max(0, h);
    const union = (d[0] + d[2]) * (d[1] + d[3]) + (t[0] + t[2]) * (t[1] + t[3]) - inter;
    l.box += (1 - inter / union) * weight;
    for (let k = 0; k < 4; k++) {
      if (w <= 0 || h <= 0 || raw[k] < -4 || raw[k] > 4) continue;
      const dI = d[k] < t[k] ? (k % 2 ? w : h) : 0;
      const dU = (k % 2 ? d[0] + d[2] : d[1] + d[3]) - dI;
      // the box loss counts three times, like the training script does
      slopes[(4 + k) * n + i] = (-3 * weight * (dI * union - inter * dU) * d[k]) / (union * union);
    }
  }
  return l;
}

export class LiveNet {
  w: Float32Array[];
  b: Float32Array[];
  steps = 0;
  private m: Float32Array[];
  private v: Float32Array[];

  constructor(r: Rng) {
    // random weights whose size keeps the signal about equally strong from layer to layer
    this.w = LAYERS.map((l) => Float32Array.from({ length: l.in * l.out * l.k * l.k }, () => normal(r) * Math.sqrt(1.6 / (l.in * l.k * l.k))));
    this.b = LAYERS.map((l) => new Float32Array(l.out));
    this.w[3].forEach((_, i, a) => (a[i] *= 0.3));
    this.b[3][0] = -2; // at the start, every cell says "probably nothing here"
    const all = [...this.w, ...this.b];
    this.m = all.map((a) => new Float32Array(a.length));
    this.v = all.map((a) => new Float32Array(a.length));
  }

  /** One pass: the picture goes in once, and the maps of all layers and the output come out. */
  pass(img: Float32Array): Passed & { raw: Float32Array[]; input: Float32Array } {
    const input = Float32Array.from(img, (v) => v - 0.5);
    const maps: Float32Array[] = [];
    const raw: Float32Array[] = [];
    let x: Float32Array = input;
    let n = SIDE;
    for (let i = 0; i < 3; i++) {
      raw.push(conv(x, n, LAYERS[i], this.w[i], this.b[i]));
      n /= 2;
      x = silu(raw[i]);
      maps.push(x);
    }
    return { input, raw, maps, out: conv(x, n, LAYERS[3], this.w[3], this.b[3]) };
  }

  /** The slopes of all weights for a batch, and its losses. */
  slopes(batch: { shapes: Shape[]; img: Float32Array }[], how: Assign) {
    const gw = this.w.map((a) => new Float32Array(a.length));
    const gb = this.b.map((a) => new Float32Array(a.length));
    const targets = batch.map((s) => assign(s.shapes, how));
    const positives = targets.reduce((a, t) => a + t.filter((j) => j >= 0).length, 0);
    const sum = { obj: 0, cls: 0, box: 0 };
    batch.forEach((s, q) => {
      const p = this.pass(s.img);
      let g: Float32Array = new Float32Array(p.out.length);
      const l = lossOf(p.out, s.shapes, targets[q], 1 / positives, g);
      sum.obj += l.obj;
      sum.cls += l.cls;
      sum.box += l.box;
      let n = GRID;
      for (let i = 3; i >= 0; i--) {
        const size = i === 3 ? n : n * 2;
        const x = i ? p.maps[i - 1] : p.input;
        const back = convBack(x, g, size, LAYERS[i], this.w[i], gw[i], gb[i], i > 0);
        if (!back) break;
        g = back;
        siluBack(p.raw[i - 1], g);
        n = size;
      }
    });
    return { gw, gb, losses: sum, positives };
  }

  /** One training step with Adam on a fresh batch of pictures. */
  step(r: Rng, how: Assign, batchSize = 16): Losses {
    const batch = Array.from({ length: batchSize }, () => greyScene(r, SIDE));
    const { gw, gb, losses } = this.slopes(batch, how);
    const t = ++this.steps;
    const rate = RATE * Math.min(1, t / 50) * (t < 1000 ? 1 : 0.3);
    [...gw, ...gb].forEach((g, i) => {
      const w = i < 4 ? this.w[i] : this.b[i - 4];
      const m = this.m[i];
      const v = this.v[i];
      const fix1 = 1 - 0.9 ** t;
      const fix2 = 1 - 0.999 ** t;
      for (let q = 0; q < w.length; q++) {
        m[q] = 0.9 * m[q] + 0.1 * g[q];
        v[q] = 0.999 * v[q] + 0.001 * g[q] * g[q];
        if (i < 4) w[q] *= 1 - rate * DECAY;
        w[q] -= (rate * (m[q] / fix1)) / (Math.sqrt(v[q] / fix2) + 1e-8);
      }
    });
    return losses;
  }
}

/** How many shapes of the test pictures are found (right class, IoU of at least 0.5), and how many boxes are wrong. */
export function score(net: LiveNet, tests: { shapes: Shape[]; img: Float32Array }[], minScore = 0.5) {
  let found = 0;
  let total = 0;
  let wrong = 0;
  for (const t of tests) {
    const dets = nms(readCells(net.pass(t.img).out, GRID, STRIDE), minScore);
    const used = new Set<number>();
    for (const d of dets) {
      const j = t.shapes.findIndex((s, i) => !used.has(i) && s.kind === d.kind && iou(boxOf(s), d) >= 0.5);
      if (j >= 0) used.add(j);
      else wrong++;
    }
    found += used.size;
    total += t.shapes.length;
  }
  return { found, total, wrong };
}
export type { Det };
