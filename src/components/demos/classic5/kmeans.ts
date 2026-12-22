import { gaussian, seeded } from "../ui";

export type KPreset = "blobs3" | "blobs4" | "uneven" | "image";

export const K_PRESETS: { id: KPreset; name: string }[] = [
  { id: "blobs3", name: "3 blobs" },
  { id: "blobs4", name: "4 blobs" },
  { id: "uneven", name: "Uneven" },
  { id: "image", name: "Image colours" },
];

export type KData = {
  /** Points with 2 or 3 coordinates, each between 0 and 10. */
  points: number[][];
  /** For the image preset: width and height; the points are its pixels, row by row, as red, green, blue. */
  image?: { w: number; h: number };
};

const r4 = (v: number) => Math.round(Math.min(10, Math.max(0, v)) * 1e4) / 1e4;

function blobs(centres: number[][], n: number[], sd: number[], seed: number): number[][] {
  const rand = seeded(seed);
  const out: number[][] = [];
  centres.forEach((c, i) => {
    for (let j = 0; j < n[i]; j++) out.push([r4(c[0] + sd[i] * gaussian(rand)), r4(c[1] + sd[i] * gaussian(rand))]);
  });
  return out;
}

/** A small sunset picture: orange sky, a pale sun, a green hill and a blue sea. */
function sunset(): KData {
  const w = 24;
  const h = 16;
  const rand = seeded(21);
  const pts: number[][] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let rgb: number[];
      const t = y / 7;
      if ((x - 16) ** 2 + (y - 5) ** 2 <= 7) rgb = [255, 236, 170];
      else if (y < 8 && x < 12 && y >= 3.5 + Math.abs(x - 5) * 0.5) rgb = [52 + 10 * t, 128 - 12 * t, 60];
      else if (y < 8) rgb = [250 - 30 * t, 110 + 70 * t, 70 + 30 * t];
      else rgb = [30 + 6 * (y - 8), 80 + 8 * (y - 8), 150 + 6 * (y - 8)];
      pts.push(rgb.map((v) => r4((v + 12 * gaussian(rand)) / 25.5)));
    }
  }
  return { points: pts, image: { w, h } };
}

export function makeKData(p: KPreset): KData {
  if (p === "blobs3") return { points: blobs([[2.5, 3], [7, 2.5], [5, 7.5]], [40, 40, 40], [0.8, 0.8, 0.8], 4) };
  if (p === "blobs4") return { points: blobs([[2.5, 2.5], [7.5, 2.5], [2.5, 7.5], [7.5, 7.2]], [30, 30, 30, 30], [0.75, 0.75, 0.75, 0.75], 9) };
  if (p === "uneven") return { points: blobs([[3.3, 5], [8, 2.3], [8.2, 7.6]], [80, 15, 15], [1.5, 0.4, 0.4], 17) };
  return sunset();
}

const d2 = (a: number[], b: number[]) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return s;
};

/** k distinct random points as the starting centres (Forgy's method). */
export function initCentres(points: number[][], k: number, seed: number): number[][] {
  const rand = seeded(1000 + seed * 7919);
  const idx = points.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, k).map((i) => [...points[i]]);
}

export function assignAll(points: number[][], centres: number[][]): number[] {
  return points.map((p) => {
    let best = 0;
    let bd = Infinity;
    centres.forEach((c, j) => {
      const d = d2(p, c);
      if (d < bd) {
        bd = d;
        best = j;
      }
    });
    return best;
  });
}

/** Moves each centre to the mean of its points; a centre without points stays where it is. */
export function updateCentres(points: number[][], assign: number[], centres: number[][]): number[][] {
  return centres.map((c, j) => {
    const members = points.filter((_, i) => assign[i] === j);
    if (members.length === 0) return c;
    return c.map((_, dim) => members.reduce((s, p) => s + p[dim], 0) / members.length);
  });
}

export function wcss(points: number[][], assign: number[], centres: number[][]): number {
  return points.reduce((s, p, i) => s + d2(p, centres[assign[i]]), 0);
}

/** Runs k-means to convergence from one start and returns the final WCSS. */
export function runKMeans(points: number[][], k: number, seed: number) {
  let centres = initCentres(points, k, seed);
  let assign = assignAll(points, centres);
  for (let it = 0; it < 100; it++) {
    centres = updateCentres(points, assign, centres);
    const next = assignAll(points, centres);
    if (next.every((v, i) => v === assign[i])) break;
    assign = next;
  }
  return { centres, assign, wcss: wcss(points, assign, centres) };
}

/** The best WCSS of a few starts, for k = 1 to maxK: the data of the elbow chart. */
export function elbow(points: number[][], maxK = 8, starts = 5): number[] {
  return Array.from({ length: maxK }, (_, i) => Math.min(...Array.from({ length: starts }, (_, s) => runKMeans(points, i + 1, s + 1).wcss)));
}
