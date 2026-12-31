// Five ways to make a photo harder, each with a strength from 0 to 5.
import { SIDE } from "./xrayEngine";
import { seeded } from "../ui-random";
import { normal } from "./shapes";

export type Trouble = "dark" | "fog" | "blur" | "noise" | "far";
export const TROUBLES: { id: Trouble; name: string; color: string; steps: string[] }[] = [
  { id: "dark", name: "Darker", color: "#7c5cff", steps: ["100 %", "60 %", "35 %", "20 %", "11 %", "6 % of the light"] },
  { id: "fog", name: "Fog", color: "#22d3ee", steps: ["100 %", "60 %", "40 %", "25 %", "15 %", "8 % of the contrast"] },
  { id: "blur", name: "Blur", color: "#f59e0b", steps: ["none", "2 px", "4 px", "7 px", "11 px", "16 px"] },
  { id: "noise", name: "Noise", color: "#f472b6", steps: ["none", "10", "25", "45", "70", "100"] },
  { id: "far", name: "Farther away", color: "#34d399", steps: ["100 %", "70 %", "50 %", "35 %", "25 %", "17 % of the size"] },
];
const LIGHT = [1, 0.6, 0.35, 0.2, 0.11, 0.06];
const CONTRAST = [1, 0.6, 0.4, 0.25, 0.15, 0.08];
const RADIUS = [0, 1, 2, 3.5, 5.5, 8];
const SIGMA = [0, 10, 25, 45, 70, 100];
export const SCALE = [1, 0.7, 0.5, 0.35, 0.25, 0.17];

/** Average over a sliding window, along rows (step 4) or columns, three times: close to a soft, round blur. */
function smooth(a: Float32Array, w: number, h: number, radius: number) {
  const r = Math.max(1, Math.round(radius / 1.7));
  const line = (start: number, step: number, n: number) => {
    const old = new Float32Array(n);
    for (let i = 0; i < n; i++) old[i] = a[start + i * step];
    let sum = 0;
    for (let i = -r; i <= r; i++) sum += old[Math.min(n - 1, Math.max(0, i))];
    for (let i = 0; i < n; i++) {
      a[start + i * step] = sum / (2 * r + 1);
      sum += old[Math.min(n - 1, i + r + 1)] - old[Math.max(0, i - r)];
    }
  };
  for (let turn = 0; turn < 3; turn++)
    for (let c = 0; c < 3; c++) {
      for (let y = 0; y < h; y++) line(4 * y * SIDE + c, 4, w);
      for (let x = 0; x < w; x++) line(4 * x + c, 4 * SIDE, h);
    }
}

/** The photo with one problem. Only the part with the photo (w × h) changes, not the grey border. */
export function trouble(rgba: Uint8ClampedArray, w: number, h: number, kind: Trouble, strength: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba);
  if (!strength) return out;
  if (kind === "far") {
    // shrink the photo around its centre; every new pixel is the average of the old ones it covers
    const s = SCALE[strength];
    for (let i = 0; i < out.length; i += 4) out[i] = out[i + 1] = out[i + 2] = 114;
    const x0 = (w * (1 - s)) / 2;
    const y0 = (h * (1 - s)) / 2;
    for (let y = Math.ceil(y0); y < Math.floor(y0 + h * s); y++)
      for (let x = Math.ceil(x0); x < Math.floor(x0 + w * s); x++) {
        const xa = Math.max(0, Math.floor((x - x0) / s));
        const xb = Math.min(w, Math.max(xa + 1, Math.floor((x + 1 - x0) / s)));
        const ya = Math.max(0, Math.floor((y - y0) / s));
        const yb = Math.min(h, Math.max(ya + 1, Math.floor((y + 1 - y0) / s)));
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let v = ya; v < yb; v++) for (let u = xa; u < xb; u++) sum += rgba[4 * (v * SIDE + u) + c];
          out[4 * (y * SIDE + x) + c] = sum / ((xb - xa) * (yb - ya));
        }
      }
    return out;
  }
  const r = seeded(7);
  const a = Float32Array.from(rgba);
  if (kind === "blur") smooth(a, w, h, RADIUS[strength]);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (let c = 0; c < 3; c++) {
        const i = 4 * (y * SIDE + x) + c;
        out[i] = kind === "dark" ? a[i] * LIGHT[strength] : kind === "fog" ? 200 + (a[i] - 200) * CONTRAST[strength] : kind === "noise" ? a[i] + SIGMA[strength] * normal(r) : a[i];
      }
  return out;
}

/** Where a box of the clean photo lies in the changed one. */
export function moved<T extends { x1: number; y1: number; x2: number; y2: number }>(b: T, w: number, h: number, kind: Trouble, strength: number): T {
  if (kind !== "far") return b;
  const s = SCALE[strength];
  const x0 = (w * (1 - s)) / 2;
  const y0 = (h * (1 - s)) / 2;
  return { ...b, x1: b.x1 * s + x0, x2: b.x2 * s + x0, y1: b.y1 * s + y0, y2: b.y2 * s + y0 };
}
