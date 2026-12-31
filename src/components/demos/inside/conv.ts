// Convolution, forwards and backwards, on plain Float32Arrays (channels first). Small and exact, for tiny networks.

/** One convolution layer: "in" channels to "out" channels, kernel k × k, stride s, padding (k - 1) / 2. */
export type ConvShape = { in: number; out: number; k: number; s: number };

/** The output columns (or rows) for which kernel cell q still lies on the input. */
const range = (q: number, pad: number, s: number, n: number, m: number): [number, number] => [Math.max(0, Math.ceil((pad - q) / s)), Math.min(m, Math.floor((n - 1 + pad - q) / s) + 1)];

/** y = w * x + b. The input is n × n, the output m × m with m = ceil(n / s). */
export function conv(x: Float32Array, n: number, c: ConvShape, w: Float32Array, b: Float32Array): Float32Array {
  const m = Math.ceil(n / c.s);
  const pad = (c.k - 1) / 2;
  const y = new Float32Array(c.out * m * m);
  for (let o = 0; o < c.out; o++) {
    y.fill(b[o], o * m * m, (o + 1) * m * m);
    for (let i = 0; i < c.in; i++) {
      for (let ky = 0; ky < c.k; ky++) {
        const [y0, y1] = range(ky, pad, c.s, n, m);
        for (let kx = 0; kx < c.k; kx++) {
          const v = w[((o * c.in + i) * c.k + ky) * c.k + kx];
          const [x0, x1] = range(kx, pad, c.s, n, m);
          for (let r = y0; r < y1; r++) {
            let p = i * n * n + (r * c.s + ky - pad) * n + x0 * c.s + kx - pad;
            for (let q = (o * m + r) * m + x0, end = q + x1 - x0; q < end; q++, p += c.s) y[q] += v * x[p];
          }
        }
      }
    }
  }
  return y;
}

/** Adds the slopes of the weights to gw and gb, and returns the slopes of the input (or nothing if it is not needed). */
export function convBack(x: Float32Array, gy: Float32Array, n: number, c: ConvShape, w: Float32Array, gw: Float32Array, gb: Float32Array, needInput: boolean): Float32Array | null {
  const m = Math.ceil(n / c.s);
  const pad = (c.k - 1) / 2;
  const gx = needInput ? new Float32Array(x.length) : null;
  for (let o = 0; o < c.out; o++) {
    let sum = 0;
    for (let q = o * m * m; q < (o + 1) * m * m; q++) sum += gy[q];
    gb[o] += sum;
    for (let i = 0; i < c.in; i++) {
      for (let ky = 0; ky < c.k; ky++) {
        const [y0, y1] = range(ky, pad, c.s, n, m);
        for (let kx = 0; kx < c.k; kx++) {
          const at = ((o * c.in + i) * c.k + ky) * c.k + kx;
          const v = w[at];
          const [x0, x1] = range(kx, pad, c.s, n, m);
          let g = 0;
          for (let r = y0; r < y1; r++) {
            let p = i * n * n + (r * c.s + ky - pad) * n + x0 * c.s + kx - pad;
            const first = (o * m + r) * m + x0;
            const end = first + x1 - x0;
            if (gx) {
              for (let q = first; q < end; q++, p += c.s) {
                g += gy[q] * x[p];
                gx[p] += v * gy[q];
              }
            } else for (let q = first; q < end; q++, p += c.s) g += gy[q] * x[p];
          }
          gw[at] += g;
        }
      }
    }
  }
  return gx;
}

/** SiLU, the activation of modern YOLO versions: x · sigmoid(x). */
export function silu(x: Float32Array): Float32Array {
  const y = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) y[i] = x[i] / (1 + Math.exp(-x[i]));
  return y;
}

/** Turns the slopes of the output of SiLU into the slopes of its input, in place. */
export function siluBack(x: Float32Array, g: Float32Array) {
  for (let i = 0; i < x.length; i++) {
    const s = 1 / (1 + Math.exp(-x[i]));
    g[i] *= s * (1 + x[i] * (1 - s));
  }
}
