// A GAN on points in the plane, small enough to train live: two networks with two hidden layers of 32 neurons
// each, Adam, and the non-saturating loss. Plain TypeScript, no packages.
import { gaussian, seeded } from "../ui";

export type Shape = "ring" | "two" | "moon";
type Rand = () => number;

/** One real point. ring: eight groups on a circle of radius 2. */
export function realPoint(shape: Shape, r: Rand): [number, number] {
  if (shape === "ring") {
    const a = (Math.floor(r() * 8) * Math.PI) / 4;
    return [2 * Math.cos(a) + gaussian(r) * 0.1, 2 * Math.sin(a) + gaussian(r) * 0.1];
  }
  if (shape === "two") {
    const k = r() < 0.5 ? -1 : 1;
    return [1.4 * k + gaussian(r) * 0.25, 0.8 * k + gaussian(r) * 0.25];
  }
  const a = r() * Math.PI;
  return [2 * Math.cos(a) + gaussian(r) * 0.08, 2.4 * Math.sin(a) - 1.1 + gaussian(r) * 0.08];
}

/** How many of the eight groups hold at least 2 % of the points. */
export function groups(points: Float32Array): number {
  const n = points.length / 2;
  const c = new Array<number>(8).fill(0);
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      if (Math.hypot(points[2 * i] - 2 * Math.cos(a), points[2 * i + 1] - 2 * Math.sin(a)) < 0.4) c[k]++;
    }
  return c.filter((v) => v > n * 0.02).length;
}

type Layer = { a: number; b: number; W: Float32Array; B: Float32Array; gW: Float32Array; gB: Float32Array; m: Float32Array[]; v: Float32Array[] };
const SLOPE = 0.2; // leaky ReLU

class Mlp {
  layers: Layer[] = [];
  private acts: Float32Array[] = [];
  private n = 0;
  private t = 0;
  constructor(sizes: number[], r: Rand) {
    for (let l = 0; l + 1 < sizes.length; l++) {
      const [a, b] = [sizes[l], sizes[l + 1]];
      const s = Math.sqrt(2 / a) * (l + 2 === sizes.length ? 0.5 : 1);
      const zero = (n: number) => new Float32Array(n);
      this.layers.push({ a, b, W: zero(a * b).map(() => gaussian(r) * s), B: zero(b), gW: zero(a * b), gB: zero(b), m: [zero(a * b), zero(b)], v: [zero(a * b), zero(b)] });
    }
  }
  forward(x: Float32Array, n: number): Float32Array {
    this.n = n;
    this.acts = [x];
    let h = x;
    this.layers.forEach((l, i) => {
      const last = i === this.layers.length - 1;
      const o = new Float32Array(n * l.b);
      for (let s = 0; s < n; s++)
        for (let j = 0; j < l.b; j++) {
          let z = l.B[j];
          for (let k = 0; k < l.a; k++) z += h[s * l.a + k] * l.W[k * l.b + j];
          o[s * l.b + j] = last || z > 0 ? z : SLOPE * z;
        }
      this.acts.push(o);
      h = o;
    });
    return h;
  }
  /** Sends the gradient back and returns the gradient at the input. keep: also collect the weight gradients. */
  backward(grad: Float32Array, keep: boolean): Float32Array {
    let g = grad;
    for (let i = this.layers.length - 1; i >= 0; i--) {
      const l = this.layers[i];
      const x = this.acts[i];
      const o = this.acts[i + 1];
      if (i < this.layers.length - 1) for (let q = 0; q < g.length; q++) if (o[q] <= 0) g[q] *= SLOPE;
      const p = new Float32Array(this.n * l.a);
      for (let s = 0; s < this.n; s++)
        for (let j = 0; j < l.b; j++) {
          const d = g[s * l.b + j];
          if (keep) l.gB[j] += d;
          for (let k = 0; k < l.a; k++) {
            p[s * l.a + k] += d * l.W[k * l.b + j];
            if (keep) l.gW[k * l.b + j] += d * x[s * l.a + k];
          }
        }
      g = p;
    }
    return g;
  }
  adam(rate: number) {
    this.t++;
    const c1 = 1 - 0.5 ** this.t;
    const c2 = 1 - 0.99 ** this.t;
    for (const l of this.layers)
      [
        [l.W, l.gW],
        [l.B, l.gB],
      ].forEach(([w, g], q) => {
        const m = l.m[q];
        const v = l.v[q];
        for (let i = 0; i < w.length; i++) {
          m[i] = 0.5 * m[i] + 0.5 * g[i];
          v[i] = 0.99 * v[i] + 0.01 * g[i] * g[i];
          w[i] -= (rate * (m[i] / c1)) / (Math.sqrt(v[i] / c2) + 1e-8);
          g[i] = 0;
        }
      });
  }
}

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
export type GanSettings = { shape: Shape; rateG: number; rateD: number; stepsG: number; stepsD: number };
const BATCH = 64;

export class Gan2d {
  private r: Rand;
  private G: Mlp;
  private D: Mlp;
  /** The same noise is used for every picture, so you can follow the points. */
  private fixed: Float32Array;
  rounds = 0;
  constructor(seed = 1) {
    this.r = seeded(seed * 1000 + 17);
    for (let i = 0; i < 5; i++) this.r();
    this.G = new Mlp([2, 32, 32, 2], this.r);
    this.D = new Mlp([2, 32, 32, 1], this.r);
    this.fixed = this.noise(400);
  }
  private noise(n: number) {
    return new Float32Array(2 * n).map(() => gaussian(this.r));
  }
  /** One round: the discriminator learns, then the generator. Returns both losses. */
  round(s: GanSettings): { d: number; g: number } {
    let d = 0;
    let g = 0;
    for (let q = 0; q < s.stepsD; q++) {
      const real = new Float32Array(2 * BATCH);
      for (let i = 0; i < BATCH; i++) real.set(realPoint(s.shape, this.r), 2 * i);
      const fake = this.G.forward(this.noise(BATCH), BATCH);
      for (const [x, label] of [
        [real, 1],
        [fake, 0],
      ] as const) {
        const o = this.D.forward(x, BATCH);
        const grad = o.map((v) => (sigmoid(v) - label) / BATCH);
        for (const v of o) d -= Math.log(Math.max(1e-9, label ? sigmoid(v) : 1 - sigmoid(v))) / BATCH / 2 / s.stepsD;
        this.D.backward(grad, true);
      }
      this.D.adam(s.rateD);
    }
    for (let q = 0; q < s.stepsG; q++) {
      const fake = this.G.forward(this.noise(BATCH), BATCH);
      const o = this.D.forward(fake, BATCH);
      for (const v of o) g -= Math.log(Math.max(1e-9, sigmoid(v))) / BATCH / s.stepsG;
      this.G.backward(this.D.backward(o.map((v) => (sigmoid(v) - 1) / BATCH), false), true);
      this.G.adam(s.rateG);
    }
    this.rounds++;
    return { d, g };
  }
  samples(): Float32Array {
    return this.G.forward(this.fixed, this.fixed.length / 2);
  }
  /** The discriminator's answer, from 0 (fake) to 1 (real), on a grid of side × side points from −3 to 3. */
  field(side: number): Float32Array {
    const x = new Float32Array(2 * side * side);
    for (let i = 0; i < side; i++)
      for (let j = 0; j < side; j++) {
        x[2 * (i * side + j)] = -3 + (6 * (j + 0.5)) / side;
        x[2 * (i * side + j) + 1] = 3 - (6 * (i + 0.5)) / side;
      }
    return this.D.forward(x, side * side).map(sigmoid);
  }
}
