import { gaussian, seeded } from "../ui";

export const W = 160;
export const H = 120;

/** A small procedural room scene: wall, wooden floor, a person, a ball, a plant in a pot and a framed picture. RGB, seeded noise. */
function makeScene(): Uint8ClampedArray {
  const rand = seeded(2203);
  const px = new Uint8ClampedArray(W * H * 3);
  const inEllipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let c: [number, number, number];
      if (y < 78) {
        const g = 1 - y * 0.0015;
        c = [200 * g, 205 * g, 214 * g];
      } else {
        const stripe = 8 * Math.sin(y * 0.9) + 4 * Math.sin(x * 0.07 + y * 0.3);
        c = [150 + stripe, 105 + stripe * 0.7, 70 + stripe * 0.4];
      }
      // Framed picture on the wall: dark frame, sky inside, a yellow sun.
      if (x >= 78 && x < 106 && y >= 12 && y < 42) {
        const inner = x >= 82 && x < 102 && y >= 16 && y < 38;
        c = inner ? (inEllipse(x, y, 95, 23, 5, 5) ? [240, 200, 60] : [110, 170, 225]) : [95, 60, 35];
      }
      // Plant: green leaves above a terracotta pot.
      if (inEllipse(x, y, 135, 40, 16, 18) && y < 58) {
        const shade = Math.sin(x * 0.5) * Math.cos(y * 0.45) * 18;
        c = [60 + shade * 0.4, 150 + shade, 70 + shade * 0.4];
      }
      if (y >= 56 && y < 80 && x >= 126 + (y - 56) * 0.15 && x < 145 - (y - 56) * 0.15) c = [200, 120, 90];
      // Person: trousers, shirt, head.
      if (x >= 38 && x < 55 && y >= 70 && y < 104 && !(x >= 45 && x < 48 && y >= 80)) c = [45, 70, 140];
      if (y >= 40 && y < 71 && x >= 34 && x < 58 && !(y < 44 && (x < 37 || x >= 55))) c = [40, 95, 200];
      if (inEllipse(x, y, 46, 31, 8, 9)) c = [230, 185, 150];
      // Ball on the floor, lit from the top left.
      if (inEllipse(x, y, 108, 96, 14, 14)) {
        const light = Math.max(0, 1 - Math.hypot(x - 103, y - 90) / 20);
        c = [150 + 100 * light, 35 + 60 * light, 35 + 60 * light];
      }
      const i = (y * W + x) * 3;
      for (let k = 0; k < 3; k++) px[i + k] = Math.round(c[k] + 5 * gaussian(rand));
    }
  }
  return px;
}

export const SCENE = makeScene();

export type Pt = { x: number; y: number; pos: boolean };
export type Box = { x0: number; y0: number; x1: number; y1: number } | null;

function seedColor(x: number, y: number) {
  const c = [0, 0, 0];
  let n = 0;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const xx = Math.min(W - 1, Math.max(0, x + dx));
      const yy = Math.min(H - 1, Math.max(0, y + dy));
      const i = (yy * W + xx) * 3;
      for (let k = 0; k < 3; k++) c[k] += SCENE[i + k];
      n++;
    }
  return c.map((v) => v / n);
}

/** Flood fill from (x, y) over 4-neighbours whose colour is within `tol` of the seed colour. */
function grow(x: number, y: number, tol: number, allowed: (i: number) => boolean, out: Uint8Array) {
  const seed = seedColor(x, y);
  const t2 = tol * tol;
  const start = y * W + x;
  if (!allowed(start)) return;
  const seen = new Uint8Array(W * H);
  const stack = [start];
  seen[start] = 1;
  while (stack.length) {
    const p = stack.pop()!;
    const i = p * 3;
    const d = (SCENE[i] - seed[0]) ** 2 + (SCENE[i + 1] - seed[1]) ** 2 + (SCENE[i + 2] - seed[2]) ** 2;
    if (d > t2 && p !== start) continue;
    out[p] = 1;
    const px = p % W;
    const py = (p - px) / W;
    const nb = [px > 0 ? p - 1 : -1, px < W - 1 ? p + 1 : -1, py > 0 ? p - W : -1, py < H - 1 ? p + W : -1];
    for (const q of nb) {
      if (q >= 0 && !seen[q] && allowed(q)) {
        seen[q] = 1;
        stack.push(q);
      }
    }
  }
}

/** Mask for a prompt (points and an optional box) at one colour tolerance. */
export function segment(points: Pt[], box: Box, tol: number): Uint8Array {
  const inBox = (i: number) => {
    if (!box) return true;
    const x = i % W;
    const y = (i - x) / W;
    return x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1;
  };
  const blocked = new Uint8Array(W * H);
  for (const p of points) if (!p.pos) grow(p.x, p.y, tol, () => true, blocked);
  const mask = new Uint8Array(W * H);
  const allowed = (i: number) => !blocked[i] && inBox(i);
  const seeds = points.filter((p) => p.pos);
  if (seeds.length === 0 && box) seeds.push({ x: Math.round((box.x0 + box.x1) / 2), y: Math.round((box.y0 + box.y1) / 2), pos: true });
  for (const p of seeds) grow(p.x, p.y, tol, allowed, mask);
  return mask;
}

export function maskIou(a: Uint8Array, b: Uint8Array) {
  let inter = 0;
  let union = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] && b[i]) inter++;
    if (a[i] || b[i]) union++;
  }
  return union === 0 ? 1 : inter / union;
}

export const area = (m: Uint8Array) => m.reduce((s, v) => s + v, 0);

export type Candidate = { tol: number; mask: Uint8Array; area: number; stability: number; border: number; score: number };

const BORDER = Array.from({ length: W * H }, (_, i) => i).filter((i) => i < W || i >= W * (H - 1) || i % W === 0 || i % W === W - 1);

/**
 * Three candidate masks at a small, the chosen and a large tolerance. Score = stability × (1 − border share):
 * stability is the IoU of the masks at 0.85 and 1.15 times the tolerance, and the border share is the part of the
 * image border the mask covers (a mask that runs off the image has usually leaked into the background).
 */
export function candidates(points: Pt[], box: Box, tol: number): Candidate[] {
  return [0.55, 1, 1.8].map((f) => {
    const t = Math.round(tol * f);
    const mask = segment(points, box, t);
    const stability = maskIou(segment(points, box, t * 0.85), segment(points, box, t * 1.15));
    const border = BORDER.reduce((s, i) => s + mask[i], 0) / BORDER.length;
    return { tol: t, mask, area: area(mask), stability, border, score: stability * (1 - border) };
  });
}
