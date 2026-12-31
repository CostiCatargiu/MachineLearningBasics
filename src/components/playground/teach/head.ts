// The part that is trained in the browser: softmax regression on the 384 features, by plain gradient descent.
import { N_FEATURES as D } from "./features";
import type { Features } from "./features";

export type Item = { vec: Float32Array; cls: number };
/** W: classes × features. The features are standardised with mean and sd of the training pictures first. */
export type Head = { k: number; W: Float32Array; b: Float32Array; mean: Float32Array; sd: Float32Array };
export type Score = { loss: number; acc: number };

export function newHead(train: Item[], k: number): Head {
  const mean = new Float32Array(D);
  const sd = new Float32Array(D);
  for (const it of train) for (let j = 0; j < D; j++) mean[j] += it.vec[j] / train.length;
  for (const it of train) for (let j = 0; j < D; j++) sd[j] += (it.vec[j] - mean[j]) ** 2 / train.length;
  let avg = 0;
  for (let j = 0; j < D; j++) avg += (sd[j] = Math.sqrt(sd[j])) / D;
  // a feature that hardly ever changes must not be blown up
  for (let j = 0; j < D; j++) sd[j] += 0.1 * avg + 1e-9;
  return { k, W: new Float32Array(k * D), b: new Float32Array(k), mean, sd };
}

export function standardise(h: Head, vec: Float32Array): Float32Array {
  const x = new Float32Array(D);
  for (let j = 0; j < D; j++) x[j] = (vec[j] - h.mean[j]) / h.sd[j];
  return x;
}

function probsOf(h: Head, x: Float32Array): number[] {
  const z: number[] = [];
  for (let c = 0; c < h.k; c++) {
    let s = h.b[c];
    for (let j = 0; j < D; j++) s += h.W[c * D + j] * x[j];
    z.push(s);
  }
  const top = Math.max(...z);
  const e = z.map((v) => Math.exp(v - top));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
}
export const predict = (h: Head, vec: Float32Array) => probsOf(h, standardise(h, vec));

/** One round of gradient descent over all training pictures, with a small pull of the weights towards 0. */
export function step(h: Head, X: Float32Array[], y: number[], rate: number) {
  const n = X.length;
  const decay = Math.max(0, 1 - (rate * 10) / n);
  const g = new Float32Array(h.k * D);
  const gb = new Float32Array(h.k);
  X.forEach((x, i) => {
    const p = probsOf(h, x);
    for (let c = 0; c < h.k; c++) {
      const err = (p[c] - (c === y[i] ? 1 : 0)) / n;
      gb[c] += err;
      for (let j = 0; j < D; j++) g[c * D + j] += err * x[j];
    }
  });
  for (let i = 0; i < g.length; i++) h.W[i] = h.W[i] * decay - rate * g[i];
  for (let c = 0; c < h.k; c++) h.b[c] -= rate * gb[c];
}

export function grade(h: Head, X: Float32Array[], y: number[]): Score {
  let loss = 0;
  let right = 0;
  X.forEach((x, i) => {
    const p = probsOf(h, x);
    loss -= Math.log(Math.max(p[y[i]], 1e-9));
    if (p.indexOf(Math.max(...p)) === y[i]) right++;
  });
  return { loss: loss / X.length, acc: right / X.length };
}

/**
 * What each of the 14 × 14 places adds to the score of a class. Averaging the features and then multiplying gives the
 * same number as multiplying at every place and then averaging, so this map is exact: its mean plus the bias is the score.
 */
export function heat(h: Head, f: Features, cls: number): Float32Array {
  const map = new Float32Array(196);
  for (let j = 0; j < 128; j++) {
    const w = h.W[cls * D + j] / h.sd[j];
    for (let i = 0; i < 196; i++) map[i] += w * (f.mid[j * 196 + i] - h.mean[j]);
  }
  for (let j = 0; j < 256; j++) {
    const w = h.W[cls * D + 128 + j] / h.sd[128 + j];
    for (let i = 0; i < 196; i++) map[i] += w * (f.deep[j * 49 + (i % 14 >> 1) + 7 * (Math.floor(i / 14) >> 1)] - h.mean[128 + j]);
  }
  return map;
}

/** The two directions in which the pictures differ most (PCA), found by repeated multiplication. */
export type Map2 = { axes: [Float32Array, Float32Array] };
export function findMap(X: Float32Array[]): Map2 {
  const axes: Float32Array[] = [];
  const dot = (a: Float32Array, b: Float32Array) => {
    let s = 0;
    for (let j = 0; j < D; j++) s += a[j] * b[j];
    return s;
  };
  for (let a = 0; a < 2; a++) {
    let v = Float32Array.from({ length: D }, (_, j) => Math.sin(j * (a + 1.3) + a));
    for (let t = 0; t < 40; t++) {
      const next = new Float32Array(D);
      for (const x of X) {
        const s = dot(x, v);
        for (let j = 0; j < D; j++) next[j] += s * x[j];
      }
      for (const u of axes) {
        const s = dot(next, u);
        for (let j = 0; j < D; j++) next[j] -= s * u[j];
      }
      const len = Math.sqrt(dot(next, next)) || 1;
      v = next.map((q) => q / len);
    }
    axes.push(v);
  }
  return { axes: [axes[0], axes[1]] };
}
export function place(m: Map2, x: Float32Array): [number, number] {
  let a = 0;
  let b = 0;
  for (let j = 0; j < D; j++) {
    a += x[j] * m.axes[0][j];
    b += x[j] * m.axes[1][j];
  }
  return [a, b];
}
