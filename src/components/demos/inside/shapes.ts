// Pictures with circles, squares and triangles, drawn the same way here as in scripts/train-mini-yolo.py.
export type Kind = 0 | 1 | 2;
export const KINDS = ["circle", "square", "triangle"] as const;
/** The colours of the three classes in every demo with shapes. */
export const KIND_COLORS = ["#22d3ee", "#f59e0b", "#f472b6"] as const;

/** A shape with its centre, its half size (pixels) and its colour (0 to 1). */
export type Shape = { kind: Kind; x: number; y: number; r: number; color: [number, number, number] };
export type Box = { x1: number; y1: number; x2: number; y2: number };
export type Det = Box & { kind: Kind; score: number; cell: number };

/** Signed distance from a point to a shape of half size r around 0; negative inside. */
export function sdf(kind: Kind, x: number, y: number, r: number) {
  if (kind === 0) return Math.hypot(x, y) - r;
  if (kind === 1) return Math.max(Math.abs(x), Math.abs(y)) - r;
  return Math.max((2 * Math.abs(x) - (y + r)) / Math.sqrt(5), y - r);
}

/** Draws the shapes over a background (channels × side × side, 0 to 1), in place. */
export function paint(img: Float32Array, shapes: Shape[], side: number, channels: 1 | 3) {
  const n = side * side;
  for (const s of shapes) {
    const x0 = Math.max(0, Math.floor(s.x - s.r - 1));
    const x1 = Math.min(side - 1, Math.ceil(s.x + s.r + 1));
    const y0 = Math.max(0, Math.floor(s.y - s.r - 1));
    const y1 = Math.min(side - 1, Math.ceil(s.y + s.r + 1));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const a = Math.min(1, Math.max(0, 0.5 - sdf(s.kind, x + 0.5 - s.x, y + 0.5 - s.y, s.r)));
        if (a > 0) for (let c = 0; c < channels; c++) img[c * n + y * side + x] = img[c * n + y * side + x] * (1 - a) + s.color[c] * a;
      }
    }
  }
}

export const boxOf = (s: Shape): Box => ({ x1: s.x - s.r, y1: s.y - s.r, x2: s.x + s.r, y2: s.y + s.r });

export function iou(a: Box, b: Box) {
  const w = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1);
  const h = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / ((a.x2 - a.x1) * (a.y2 - a.y1) + (b.x2 - b.x1) * (b.y2 - b.y1) - w * h);
}

const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));

/**
 * Reads the output of a small YOLO: 8 maps of grid × grid numbers (objectness, three class scores, and the
 * logarithms of the distances from the cell's centre to the left, top, right and bottom side, in cells).
 */
export function readCells(out: Float32Array, grid: number, stride: number): Det[] {
  const n = grid * grid;
  const dets: Det[] = [];
  for (let i = 0; i < n; i++) {
    let kind: Kind = 0;
    for (const k of [1, 2] as Kind[]) if (out[(1 + k) * n + i] > out[(1 + kind) * n + i]) kind = k;
    const d = (j: number) => Math.exp(Math.min(4, Math.max(-4, out[(4 + j) * n + i]))) * stride;
    const cx = ((i % grid) + 0.5) * stride;
    const cy = (Math.floor(i / grid) + 0.5) * stride;
    dets.push({ x1: cx - d(0), y1: cy - d(1), x2: cx + d(2), y2: cy + d(3), kind, score: sigmoid(out[i]) * sigmoid(out[(1 + kind) * n + i]), cell: i });
  }
  return dets;
}

/** Non-maximum suppression per class; the best boxes first. */
export function nms(dets: Det[], minScore: number, maxIou = 0.5): Det[] {
  const keep: Det[] = [];
  for (const d of dets.filter((q) => q.score >= minScore).sort((a, b) => b.score - a.score)) {
    if (!keep.some((k) => k.kind === d.kind && iou(k, d) > maxIou)) keep.push(d);
  }
  return keep;
}

export type Rng = () => number;
/** Normal random numbers from uniform ones. */
export const normal = (r: Rng) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/** A grey picture with one or two shapes, for the training demo. */
export function greyScene(r: Rng, side: number): { shapes: Shape[]; img: Float32Array } {
  const base = 0.15 + 0.7 * r();
  const n = r() < 0.5 ? 1 : 2;
  const shapes: Shape[] = [];
  for (let tries = 0; shapes.length < n && tries < 30; tries++) {
    const size = 5 + 6 * r();
    const x = size + 1 + r() * (side - 2 * size - 2);
    const y = size + 1 + r() * (side - 2 * size - 2);
    if (shapes.some((s) => Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) < s.r + size)) continue;
    let c = r();
    while (Math.abs(c - base) < 0.3) c = r();
    shapes.push({ kind: Math.floor(r() * 3) as Kind, x, y, r: size, color: [c, c, c] });
  }
  const img = new Float32Array(side * side).fill(base);
  paint(img, shapes, side, 1);
  for (let i = 0; i < img.length; i++) img[i] += 0.03 * normal(r);
  return { shapes, img };
}

/** A coloured background: two colours that blend, sometimes stripes, and a little noise. */
export function colourBackground(r: Rng, side: number, plain = false): Float32Array {
  const a = [r(), r(), r()];
  const mix = 0.5 * r();
  const b = a.map((v) => v + (r() - v) * mix);
  const turn = 2 * Math.PI * r();
  const stripes = !plain && r() < 0.4;
  const turn2 = 2 * Math.PI * r();
  const f = 3 + 6 * r();
  const strength = 0.12 * (0.3 + 0.7 * r());
  const noise = 0.05 * r();
  const img = new Float32Array(3 * side * side);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const u = (x + 0.5) / side;
      const v = (y + 0.5) / side;
      const t = Math.min(1, Math.max(0, 0.5 + (u - 0.5) * Math.cos(turn) + (v - 0.5) * Math.sin(turn)));
      const s = stripes ? strength * Math.sign(Math.sin(2 * Math.PI * f * (u * Math.cos(turn2) + v * Math.sin(turn2)))) : 0;
      for (let c = 0; c < 3; c++) img[c * side * side + y * side + x] = Math.min(1, Math.max(0, a[c] * (1 - t) + b[c] * t + s + noise * normal(r)));
    }
  }
  return img;
}

/** One to four coloured shapes that do not overlap much. */
export function colourScene(r: Rng, side: number): { shapes: Shape[]; bg: Float32Array } {
  const bg = colourBackground(r, side);
  const n = 1 + Math.floor(4 * r());
  const shapes: Shape[] = [];
  for (let tries = 0; shapes.length < n && tries < 40; tries++) {
    const size = 4.5 + 10.5 * r() * (r() < 0.6 ? 1 : 0.5);
    const x = size + 1 + r() * (side - 2 * size - 2);
    const y = size + 1 + r() * (side - 2 * size - 2);
    if (shapes.some((s) => Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) < (s.r + size) * 0.9)) continue;
    const at = Math.floor(y) * side + Math.floor(x);
    let color: [number, number, number] = [r(), r(), r()];
    for (let k = 0; k < 20 && Math.abs(color[0] - bg[at]) + Math.abs(color[1] - bg[side * side + at]) + Math.abs(color[2] - bg[2 * side * side + at]) < 0.7; k++) color = [r(), r(), r()];
    shapes.push({ kind: Math.floor(r() * 3) as Kind, x, y, r: size, color });
  }
  return { shapes, bg };
}
