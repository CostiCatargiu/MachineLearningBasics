import { asset } from "@/lib/site";
// Small networks in plain TypeScript: the parts of a transformer and of an image generator, for the demos of the
// last module. The weights were trained with PyTorch by scripts/train-small-models.py and are stored as 16-bit integers.

export type Tensor = { shape: number[]; data: Float32Array };
export type Weights = Record<string, Tensor>;
type Packed = Record<string, { shape: number[]; scale: number; data: string }>;

export function unpack(p: Packed): Weights {
  const out: Weights = {};
  for (const [name, t] of Object.entries(p)) {
    const bin = atob(t.data);
    const data = new Float32Array(bin.length / 2);
    for (let i = 0; i < data.length; i++) {
      const v = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8);
      data[i] = (v > 32767 ? v - 65536 : v) * t.scale;
    }
    out[name] = { shape: t.shape, data };
  }
  return out;
}

const cache = new Map<string, Promise<unknown>>();
/** Downloads a JSON file once per page. */
export function load<T>(url: string): Promise<T> {
  let p = cache.get(url);
  if (!p) {
    p = fetch(asset(url)).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    });
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p as Promise<T>;
}
export type PackedWeights = Packed;

/** Rows of x (n × a) times a weight of shape b × a, plus a bias. */
export function linear(x: Float32Array, w: Tensor, bias?: Tensor): Float32Array {
  const [b, a] = w.shape;
  const n = x.length / a;
  const out = new Float32Array(n * b);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < b; j++) {
      let s = bias ? bias.data[j] : 0;
      for (let k = 0; k < a; k++) s += x[i * a + k] * w.data[j * a + k];
      out[i * b + j] = s;
    }
  return out;
}

function layerNorm(x: Float32Array, d: number, w: Weights, name: string): Float32Array {
  const g = w[`${name}.weight`].data;
  const b = w[`${name}.bias`].data;
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i += d) {
    let mean = 0;
    let v = 0;
    for (let j = 0; j < d; j++) mean += x[i + j] / d;
    for (let j = 0; j < d; j++) v += (x[i + j] - mean) ** 2 / d;
    const sd = Math.sqrt(v + 1e-5);
    for (let j = 0; j < d; j++) out[i + j] = ((x[i + j] - mean) / sd) * g[j] + b[j];
  }
  return out;
}

/** Abramowitz and Stegun's approximation of the error function, accurate to about 1e-7. */
function erf(x: number) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x < 0 ? -y : y;
}
const gelu = (x: number) => 0.5 * x * (1 + erf(x / Math.SQRT2));

export function softmax(v: ArrayLike<number>): number[] {
  const a = Array.from(v);
  const m = Math.max(...a);
  const e = a.map((x) => Math.exp(x - m));
  const s = e.reduce((p, q) => p + q, 0);
  return e.map((x) => x / s);
}

/** One transformer block. Returns the new rows and the attention weights as [head][row][column]. */
export function block(x: Float32Array, d: number, w: Weights, name: string, heads: number, causal: boolean): { x: Float32Array; att: number[][][] } {
  const n = x.length / d;
  const dh = d / heads;
  const h = layerNorm(x, d, w, `${name}.n1`);
  const q = linear(h, w[`${name}.q.weight`]);
  const k = linear(h, w[`${name}.k.weight`]);
  const v = linear(h, w[`${name}.v.weight`]);
  const mix = new Float32Array(n * d);
  const att: number[][][] = [];
  for (let a = 0; a < heads; a++) {
    const rows: number[][] = [];
    for (let i = 0; i < n; i++) {
      const score: number[] = [];
      for (let j = 0; j < n; j++) {
        if (causal && j > i) {
          score.push(-Infinity);
          continue;
        }
        let s = 0;
        for (let c = a * dh; c < (a + 1) * dh; c++) s += q[i * d + c] * k[j * d + c];
        score.push(s / Math.sqrt(dh));
      }
      const p = softmax(score);
      rows.push(p);
      for (let j = 0; j < n; j++) if (p[j]) for (let c = a * dh; c < (a + 1) * dh; c++) mix[i * d + c] += p[j] * v[j * d + c];
    }
    att.push(rows);
  }
  const o = linear(mix, w[`${name}.o.weight`]);
  const y = x.map((e, i) => e + o[i]);
  const m = linear(linear(layerNorm(y, d, w, `${name}.n2`), w[`${name}.a.weight`], w[`${name}.a.bias`]).map(gelu), w[`${name}.b.weight`], w[`${name}.b.bias`]);
  return { x: y.map((e, i) => e + m[i]), att };
}

/** Final normalization and output layer for one row. */
export function head(x: Float32Array, d: number, row: number, w: Weights): number[] {
  return softmax(linear(layerNorm(x.slice(row * d, (row + 1) * d), d, w, "nf"), w["out.weight"], w["out.bias"]));
}

// ---------- the digit transformers ----------
export const START = 10;
/** A one-block GPT-style model over the tokens 0 to 9 and ">". */
export function runTiny(w: Weights, tokens: number[]): { probs: number[]; att: number[][] } {
  const d = 32;
  const x = new Float32Array(tokens.length * d);
  tokens.forEach((t, i) => {
    for (let j = 0; j < d; j++) x[i * d + j] = w["tok.weight"].data[t * d + j] + (w.pos ? w.pos.data[i * d + j] : 0);
  });
  const r = block(x, d, w, "bl.0", 1, true);
  return { probs: head(r.x, d, tokens.length - 1, w), att: r.att[0] };
}

// ---------- the vision transformer ----------
/** 28 × 28 values from 0 to 1 become 49 patches of 4 × 4 pixels, in reading order. */
export function toPatches(img: Float32Array): Float32Array {
  const out = new Float32Array(784);
  for (let r = 0; r < 7; r++)
    for (let c = 0; c < 7; c++) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) out[(r * 7 + c) * 16 + y * 4 + x] = img[(r * 4 + y) * 28 + c * 4 + x];
  return out;
}
/** att: [layer][head][row][column]; row and column 0 are the class token. */
export function runVit(w: Weights, patches: Float32Array): { probs: number[]; att: number[][][][] } {
  const d = 32;
  const emb = linear(patches, w["emb.weight"], w["emb.bias"]);
  let x: Float32Array = new Float32Array(50 * d);
  x.set(w.cls.data);
  x.set(emb, d);
  if (w.pos) x = x.map((v, i) => v + w.pos.data[i]);
  const att: number[][][][] = [];
  for (const l of [0, 1]) {
    const r = block(x, d, w, `bl.${l}`, 4, false);
    x = r.x;
    att.push(r.att);
  }
  return { probs: head(x, d, 0, w), att };
}

// ---------- the digit generator ----------
export const NOISE = 16;
const conv3 = (x: Float32Array, side: number, w: Tensor, b: Tensor): Float32Array => {
  const [o, c] = w.shape;
  const out = new Float32Array(o * side * side);
  for (let f = 0; f < o; f++)
    for (let y = 0; y < side; y++)
      for (let q = 0; q < side; q++) {
        let s = b.data[f];
        for (let k = 0; k < c; k++)
          for (let dy = 0; dy < 3; dy++) {
            const yy = y + dy - 1;
            if (yy < 0 || yy >= side) continue;
            for (let dx = 0; dx < 3; dx++) {
              const xx = q + dx - 1;
              if (xx >= 0 && xx < side) s += x[(k * side + yy) * side + xx] * w.data[((f * c + k) * 3 + dy) * 3 + dx];
            }
          }
        out[(f * side + y) * side + q] = s;
      }
  return out;
};
const relu = (x: Float32Array) => x.map((v) => (v > 0 ? v : 0));
const double = (x: Float32Array, side: number): Float32Array => {
  const c = x.length / side / side;
  const s2 = side * 2;
  const out = new Float32Array(c * s2 * s2);
  for (let k = 0; k < c; k++) for (let y = 0; y < s2; y++) for (let q = 0; q < s2; q++) out[(k * s2 + y) * s2 + q] = x[(k * side + (y >> 1)) * side + (q >> 1)];
  return out;
};
/** 16 random numbers and a digit become a picture: 28 × 28 values from 0 to 1. */
export function generate(w: Weights, z: number[], digit: number): Float32Array {
  const input = new Float32Array(NOISE + 10);
  input.set(z);
  input[NOISE + digit] = 1;
  let x = relu(linear(input, w["f.weight"], w["f.bias"]));
  x = relu(conv3(double(x, 7), 14, w["c1.weight"], w["c1.bias"]));
  x = relu(conv3(double(x, 14), 28, w["c2.weight"], w["c2.bias"]));
  return conv3(x, 28, w["c3.weight"], w["c3.bias"]).map((v) => (Math.tanh(v) + 1) / 2);
}
