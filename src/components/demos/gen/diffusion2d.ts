// Diffusion on points in the plane. The best possible denoiser is known here, because the training data is a known set
// of points: it is a weighted average of them. In a real model a network learns this step from examples.
import { gaussian, seeded } from "../ui";
import { realPoint } from "./gan2d";
import type { Shape } from "./gan2d";

export const LEVELS = 40;
/** How much of the point is left (keep) and how much noise is in it (noise), at level t. keep² + noise² = 1. */
export function mixAt(t: number) {
  const a = (t / LEVELS) * (Math.PI / 2) * 0.99;
  return { keep: Math.cos(a), noise: Math.sin(a) };
}
export function makeData(shape: Shape, n: number, seed: number): Float32Array {
  const r = seeded(seed);
  const out = new Float32Array(2 * n);
  for (let i = 0; i < n; i++) out.set(realPoint(shape, r), 2 * i);
  return out;
}
export function makeNoise(n: number, seed: number): Float32Array {
  const r = seeded(seed);
  for (let i = 0; i < 5; i++) r();
  return new Float32Array(2 * n).map(() => gaussian(r));
}
/** Adds noise to the data: level 0 is the data, level 40 is almost pure noise. */
export function addNoise(data: Float32Array, noise: Float32Array, t: number): Float32Array {
  const m = mixAt(t);
  return data.map((v, i) => m.keep * v + m.noise * noise[i]);
}
/** The average of all data points that could have led to (x, y), each weighted by how likely it is. */
export function denoise(x: number, y: number, t: number, data: Float32Array): [number, number] {
  const m = mixAt(t);
  // the training points get a little width, so that the result is not an exact copy of one of them
  const v = 2 * (m.noise ** 2 + (m.keep * 0.06) ** 2);
  let best = Infinity;
  const d2 = new Float32Array(data.length / 2);
  for (let i = 0; i < d2.length; i++) {
    d2[i] = (x - m.keep * data[2 * i]) ** 2 + (y - m.keep * data[2 * i + 1]) ** 2;
    if (d2[i] < best) best = d2[i];
  }
  let s = 0;
  let a = 0;
  let b = 0;
  for (let i = 0; i < d2.length; i++) {
    const w = Math.exp((best - d2[i]) / v);
    s += w;
    a += w * data[2 * i];
    b += w * data[2 * i + 1];
  }
  return [a / s, b / s];
}
/** Goes from noise back to data in the given number of steps. Returns the points at every level it visits, noise first. */
export function sample(start: Float32Array, data: Float32Array, steps: number): { t: number; x: Float32Array }[] {
  const out = [{ t: LEVELS, x: start }];
  for (let k = 0; k < steps; k++) {
    const t = LEVELS * (1 - k / steps);
    const to = LEVELS * (1 - (k + 1) / steps);
    const m = mixAt(t);
    const q = mixAt(to);
    const x = out[k].x;
    const next = new Float32Array(x.length);
    for (let i = 0; i < x.length; i += 2) {
      const [a, b] = denoise(x[i], x[i + 1], t, data);
      // what is left after taking the guess away is the noise; put back as much of it as the next level needs
      next[i] = q.keep * a + (q.noise * (x[i] - m.keep * a)) / m.noise;
      next[i + 1] = q.keep * b + (q.noise * (x[i + 1] - m.keep * b)) / m.noise;
    }
    out.push({ t: to, x: next });
  }
  return out;
}
