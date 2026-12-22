// Data and maths of the task-aligned assigner demo (lesson 19). Pure functions, no React.

export const STRIDE = 8;
export const COLS = 24;
export const ROWS = 14;

export type Box = { x1: number; y1: number; x2: number; y2: number };
export type Obj = { name: string; box: Box; color: string };
export type Candidate = { obj: number; col: number; row: number; s: number; u: number };

export const OBJECTS: Obj[] = [
  { name: "small object", box: { x1: 36, y1: 36, x2: 66, y2: 64 }, color: "#f472b6" },
  { name: "large object", box: { x1: 96, y1: 16, x2: 176, y2: 100 }, color: "#22d3ee" },
];

function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const clip = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The anchor points inside each box, with a plausible class score s and IoU u for each, as in the
 * middle of training: high near the centre of the large object, lower and noisier on the small one.
 */
function makeCandidates(): Candidate[] {
  const rand = lcg(19);
  const noise = () => (rand() + rand() + rand() - 1.5) / 0.5; // roughly a standard normal
  const out: Candidate[] = [];
  OBJECTS.forEach((o, obj) => {
    const small = obj === 0;
    const cx = (o.box.x1 + o.box.x2) / 2;
    const cy = (o.box.y1 + o.box.y2) / 2;
    const hw = (o.box.x2 - o.box.x1) / 2;
    const hh = (o.box.y2 - o.box.y1) / 2;
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const px = (col + 0.5) * STRIDE;
        const py = (row + 0.5) * STRIDE;
        if (px < o.box.x1 || px > o.box.x2 || py < o.box.y1 || py > o.box.y2) continue;
        const d = Math.max(Math.abs(px - cx) / hw, Math.abs(py - cy) / hh);
        const u = small ? clip(0.55 - 0.3 * d * d + 0.1 * noise(), 0.05, 0.95) : clip(0.86 - 0.35 * d * d + 0.05 * noise(), 0.05, 0.95);
        const s = small ? clip(0.1 + 0.35 * u + 0.05 * noise(), 0.02, 0.95) : clip(0.2 + 0.6 * u * (1 - 0.3 * d) + 0.06 * noise(), 0.02, 0.95);
        out.push({ obj, col, row, s: Math.round(s * 100) / 100, u: Math.round(u * 100) / 100 });
      }
    }
  });
  return out;
}

export const CANDIDATES: Candidate[] = makeCandidates();

export const metric = (s: number, u: number, alpha: number, beta: number) => s ** alpha * u ** beta;

export type ObjResult = {
  /** Indices into CANDIDATES of this object's points. */
  points: number[];
  /** Indices of the top-k points, best first. */
  top: number[];
  tMax: number;
  /** Sum of t / tMax over the positives: how much training signal the object gets. */
  effective: number;
};

/** Top-k by t = s^alpha * u^beta for each object; ties go to the lower index. */
export function assign(alpha: number, beta: number, k: number): { t: number[]; objs: ObjResult[] } {
  const t = CANDIDATES.map((c) => metric(c.s, c.u, alpha, beta));
  const objs = OBJECTS.map((_, obj) => {
    const points = CANDIDATES.map((c, i) => (c.obj === obj ? i : -1)).filter((i) => i >= 0);
    const order = [...points].sort((a, b) => t[b] - t[a] || a - b);
    const top = order.slice(0, k);
    const tMax = t[order[0]] || 1;
    const effective = top.reduce((a, i) => a + t[i] / tMax, 0);
    return { points, top, tMax, effective };
  });
  return { t, objs };
}
