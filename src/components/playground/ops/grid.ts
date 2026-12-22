// Small number grids for the "Step by step on numbers" panels of the Image operations lab. Pure functions.

export type Grid = number[][];
export type PadMode = "zero" | "reflect" | "replicate";

/** A number as the lessons write it: whole numbers plain, others with up to `d` decimals. */
export function fmt(v: number, d = 2): string {
  if (!Number.isFinite(v)) return String(v);
  const r = Math.round(v * 10 ** d) / 10 ** d;
  const s = Object.is(r, -0) ? "0" : String(r);
  return s.replace("-", "−");
}

export function zeros(h: number, w: number, v = 0): Grid {
  return Array.from({ length: h }, () => Array(w).fill(v));
}

function reflect101(i: number, n: number) {
  if (n === 1) return 0;
  while (i < 0 || i >= n) i = i < 0 ? -i : 2 * n - 2 - i;
  return i;
}

/** The grid with p cells added on every side, and which cells are padding. */
export function padGrid(g: Grid, p: number, mode: PadMode): { grid: Grid; isPad: boolean[][] } {
  const h = g.length;
  const w = g[0].length;
  const grid: Grid = [];
  const isPad: boolean[][] = [];
  for (let y = -p; y < h + p; y++) {
    const row: number[] = [];
    const prow: boolean[] = [];
    for (let x = -p; x < w + p; x++) {
      const inside = y >= 0 && y < h && x >= 0 && x < w;
      prow.push(!inside);
      if (inside) row.push(g[y][x]);
      else if (mode === "zero") row.push(0);
      else if (mode === "replicate") row.push(g[Math.min(h - 1, Math.max(0, y))][Math.min(w - 1, Math.max(0, x))]);
      else row.push(g[reflect101(y, h)][reflect101(x, w)]);
    }
    grid.push(row);
    isPad.push(prow);
  }
  return { grid, isPad };
}

/** The k x k (or kh x kw) window whose top-left cell is (y, x). */
export function windowAt(g: Grid, y: number, x: number, kh: number, kw = kh): Grid {
  return g.slice(y, y + kh).map((r) => r.slice(x, x + kw));
}

/** The output size of a sliding window: floor((n + 2p - k) / s) + 1. */
export function outSize(n: number, k: number, p: number, s: number) {
  return Math.floor((n + 2 * p - k) / s) + 1;
}

/** A kernel as whole numbers over a divisor, so the arithmetic can show "100 · 1/9". */
export type KernelDef = { id: KernelId; label: string; num: Grid; div: number; about: string };
export type KernelId = "box" | "gauss" | "sharpen" | "sobelx" | "sobely" | "laplacian" | "emboss" | "vedge" | "custom";

export const KERNELS: KernelDef[] = [
  { id: "box", label: "Box blur", num: [[1, 1, 1], [1, 1, 1], [1, 1, 1]], div: 9, about: "The plain average of the 9 pixels. Sum 1, so flat areas keep their brightness." },
  { id: "gauss", label: "Gaussian", num: [[1, 2, 1], [2, 4, 2], [1, 2, 1]], div: 16, about: "A weighted average: the centre counts 4/16, the corners 1/16. A softer blur than the box." },
  { id: "sharpen", label: "Sharpen", num: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]], div: 1, about: "The pixel plus its difference from the 4 neighbours. Sum 1: flat areas stay, edges get more contrast." },
  { id: "sobelx", label: "Sobel x", num: [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], div: 1, about: "The right column minus the left column. Sum 0: positive where the image gets brighter to the right." },
  { id: "sobely", label: "Sobel y", num: [[-1, -2, -1], [0, 0, 0], [1, 2, 1]], div: 1, about: "The bottom row minus the top row. Sum 0: positive where the image gets brighter downwards." },
  { id: "laplacian", label: "Laplacian", num: [[0, 1, 0], [1, -4, 1], [0, 1, 0]], div: 1, about: "The 4 neighbours minus 4 times the centre. Sum 0: large at thin lines, corners and noise." },
  { id: "emboss", label: "Emboss", num: [[-2, -1, 0], [-1, 1, 1], [0, 1, 2]], div: 1, about: "Bottom-right minus top-left, plus the pixel itself. Edges look raised, lit from one side." },
  { id: "vedge", label: "Vertical edges", num: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], div: 1, about: "The right column minus the left column, all weights 1: the edge kernel of lesson 12." },
];

export const kernelById = (id: KernelId) => KERNELS.find((k) => k.id === id) ?? KERNELS[0];

/** The kernel of a KernelDef as a stable { num, div } object, the default of an editable kernel. */
const KERN_CACHE = new Map<string, { num: Grid; div: number }>();
export function kernOf(def: { id: string; num: Grid; div: number }) {
  let k = KERN_CACHE.get(def.id);
  if (!k || k.num !== def.num || k.div !== def.div) {
    k = { num: def.num, div: def.div };
    KERN_CACHE.set(def.id, k);
  }
  return k;
}

export function kernelValues(num: Grid, div: number): Grid {
  return num.map((r) => r.map((v) => v / div));
}

/** "1/9", "−1", "2/16": one kernel entry as the arithmetic shows it. */
export function weightText(num: number, div: number): string {
  if (div === 1) return fmt(num);
  return num === 0 ? "0" : `${fmt(num)}/${div}`;
}

/** Sum of the products of a window and a kernel, and the written-out arithmetic. */
export function dotText(win: Grid, num: Grid, div: number): { value: number; text: string } {
  let s = 0;
  const terms: string[] = [];
  for (let a = 0; a < num.length; a++)
    for (let b = 0; b < num[0].length; b++) {
      s += (win[a][b] * num[a][b]) / div;
      terms.push(`${fmt(win[a][b])}·${weightText(num[a][b], div).replace(/^−(.*)$/, "(−$1)")}`);
    }
  return { value: s, text: `${terms.join(" + ")} = ${fmt(s)}` };
}

/** Correlation of a whole grid (no padding): what a deep learning "convolution" computes. */
export function correlate(g: Grid, k: Grid, s = 1): Grid {
  const kh = k.length;
  const kw = k[0].length;
  const oh = Math.floor((g.length - kh) / s) + 1;
  const ow = Math.floor((g[0].length - kw) / s) + 1;
  const out = zeros(oh, ow);
  for (let i = 0; i < oh; i++)
    for (let j = 0; j < ow; j++) {
      let v = 0;
      for (let a = 0; a < kh; a++) for (let b = 0; b < kw; b++) v += g[i * s + a][j * s + b] * k[a][b];
      out[i][j] = v;
    }
  return out;
}

export const flip = (k: Grid): Grid => k.map((r) => [...r].reverse()).reverse();

// ---------- editing ----------

export const sameGrid = (a: Grid, b: Grid) => a.length === b.length && a.every((r, i) => r.length === b[i].length && r.every((v, j) => v === b[i][j]));

/** A kernel as whole numbers (or decimals) over a divisor. */
export type Kern = { num: Grid; div: number };
export const sameKern = (a: Kern, b: Kern) => a.div === b.div && sameGrid(a.num, b.num);

/** A grid of whole numbers from lo to hi, the same for the same seed. */
export function randomGrid(h: number, w: number, lo: number, hi: number, seed: number): Grid {
  let s = (seed * 2654435761) >>> 0 || 1;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
  return Array.from({ length: h }, () => Array.from({ length: w }, () => lo + Math.floor(next() * (hi - lo + 1))));
}

export const gridSum = (g: Grid) => g.flat().reduce((a, b) => a + b, 0);

/** What the sum of a kernel does to a flat area. */
export function kernelSumText(s: number): string {
  if (Math.abs(s) < 1e-9) return "Sum 0: flat areas become 0, so only changes show.";
  if (Math.abs(s - 1) < 1e-9) return "Sum 1: flat areas keep their brightness.";
  const t = fmt(s, 3);
  return `Sum ${t}: flat areas are multiplied by ${t}, so they get ${s > 1 ? "brighter" : s > 0 ? "darker" : "negative"}.`;
}

/** The position of the largest value of a grid (the first one, row by row) and how many cells share it. */
export function argMax(g: Grid): { v: number; y: number; x: number; ties: number } {
  let best = { v: -Infinity, y: 0, x: 0, ties: 0 };
  g.forEach((r, y) =>
    r.forEach((v, x) => {
      if (v > best.v + 1e-9) best = { v, y, x, ties: 1 };
      else if (Math.abs(v - best.v) <= 1e-9) best.ties++;
    }),
  );
  return best;
}

/** Kernel presets offered by every kernel editor. */
export const KERNEL_PRESETS: { id: string; label: string; k: Kern }[] = [
  { id: "identity", label: "Identity", k: { num: [[0, 0, 0], [0, 1, 0], [0, 0, 0]], div: 1 } },
  { id: "box", label: "Box blur", k: { num: [[1, 1, 1], [1, 1, 1], [1, 1, 1]], div: 9 } },
  { id: "gauss", label: "Gaussian", k: { num: [[1, 2, 1], [2, 4, 2], [1, 2, 1]], div: 16 } },
  { id: "sharpen", label: "Sharpen", k: { num: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]], div: 1 } },
  { id: "sobelx", label: "Sobel x", k: { num: [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], div: 1 } },
  { id: "sobely", label: "Sobel y", k: { num: [[-1, -2, -1], [0, 0, 0], [1, 2, 1]], div: 1 } },
  { id: "laplacian", label: "Laplacian", k: { num: [[0, 1, 0], [1, -4, 1], [0, 1, 0]], div: 1 } },
  { id: "vedge", label: "Vertical edges", k: { num: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], div: 1 } },
  { id: "hedge", label: "Horizontal edges", k: { num: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]], div: 1 } },
  { id: "emboss", label: "Emboss", k: { num: [[-2, -1, 0], [-1, 1, 1], [0, 1, 2]], div: 1 } },
];

// ---------- the example grids of the lessons ----------

/** Lesson 12, ConvAnimDiagram: a 6 x 6 image, dark on the left and bright on the right. */
export const CONV_6x6: Grid = [
  [1, 1, 1, 3, 3, 3],
  [0, 1, 1, 3, 2, 3],
  [1, 0, 1, 2, 3, 3],
  [1, 1, 0, 3, 3, 2],
  [0, 1, 1, 3, 3, 3],
  [1, 0, 1, 2, 3, 3],
];

/** Lesson 12: a grey wall of 100 with one noisy speck of 190 in the middle (5 x 5, so 9 windows hold the speck). */
export const SPECK: Grid = [
  [100, 100, 100, 100, 100],
  [100, 100, 100, 100, 100],
  [100, 100, 190, 100, 100],
  [100, 100, 100, 100, 100],
  [100, 100, 100, 100, 100],
];

/** Lesson 13, the running example: a dark part (0), a bright part (9) and a step in the edge. */
export const RUNNING: Grid = [
  [0, 0, 0, 9, 9],
  [0, 0, 0, 9, 9],
  [0, 0, 9, 9, 9],
  [0, 0, 9, 9, 9],
  [0, 0, 9, 9, 9],
];

/** Lesson 13, mean or median: a flat area of 2 with one white speck of 9 (5 x 5, the speck in the middle). */
export const MEDIAN_SPECK: Grid = [
  [2, 2, 2, 2, 2],
  [2, 2, 2, 2, 2],
  [2, 2, 9, 2, 2],
  [2, 2, 2, 2, 2],
  [2, 2, 2, 2, 2],
];

/** Lesson 14: the 4 x 4 map of the max pooling example. */
export const POOL_4x4: Grid = [
  [1, 3, 2, 0],
  [4, 6, 1, 1],
  [0, 2, 5, 7],
  [1, 1, 3, 8],
];

/** A 7 x 7 feature map for 3 x 3 pooling with stride 2 (overlapping windows). */
export const POOL_7x7: Grid = [
  [1, 3, 2, 0, 4, 1, 0],
  [4, 6, 1, 1, 2, 0, 3],
  [0, 2, 5, 7, 1, 2, 1],
  [1, 1, 3, 8, 0, 6, 2],
  [2, 0, 1, 2, 9, 1, 0],
  [3, 4, 0, 1, 2, 3, 5],
  [0, 1, 2, 0, 1, 4, 2],
];
