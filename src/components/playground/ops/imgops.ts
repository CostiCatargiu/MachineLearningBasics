// Image-level operations of the Image operations lab, on grey 8-bit images, with typed arrays. Pure functions.
import type { Img } from "../../demos/opencv/imgproc";
import { blank } from "../../demos/opencv/imgproc";

export type F = { w: number; h: number; data: Float32Array };

export function toF(img: Img): F {
  return { w: img.w, h: img.h, data: Float32Array.from(img.data) };
}

/** Clip to 0..255. */
export function fToImg(f: F): Img {
  return { w: f.w, h: f.h, c: 1, data: Uint8ClampedArray.from(f.data) };
}

/** Stretch min..max to 0..255. */
export function fStretch(f: F): Img {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of f.data) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const s = hi > lo ? 255 / (hi - lo) : 0;
  const out = blank(f.w, f.h, 1);
  for (let i = 0; i < f.data.length; i++) out.data[i] = (f.data[i] - lo) * s;
  return out;
}

/** Signed values in colour: cyan for positive, pink for negative, black for 0 (scaled by the largest |value|). */
export function fSigned(f: F, gain = 1): Img {
  let m = 0;
  for (const v of f.data) m = Math.max(m, Math.abs(v));
  const inv = m > 0 ? gain / m : 0;
  const out = blank(f.w, f.h, 3);
  for (let i = 0; i < f.data.length; i++) {
    const v = f.data[i];
    const t = Math.min(1, Math.abs(v) * inv);
    const o = 3 * i;
    if (v >= 0) {
      out.data[o] = 34 * t;
      out.data[o + 1] = 211 * t;
      out.data[o + 2] = 238 * t;
    } else {
      out.data[o] = 244 * t;
      out.data[o + 1] = 114 * t;
      out.data[o + 2] = 182 * t;
    }
  }
  return out;
}

/** |value| as brightness, scaled so the largest is white. */
export function fAbs(f: F, gain = 1): Img {
  let m = 0;
  for (const v of f.data) m = Math.max(m, Math.abs(v));
  const s = m > 0 ? (255 * gain) / m : 0;
  const out = blank(f.w, f.h, 1);
  for (let i = 0; i < f.data.length; i++) out.data[i] = Math.abs(f.data[i]) * s;
  return out;
}

const refl = (i: number, n: number) => (n === 1 ? 0 : i < 0 ? Math.min(-i, n - 1) : i >= n ? Math.max(2 * n - 2 - i, 0) : i);

/** Correlation with a k x k kernel (k odd), same size, mirrored border (OpenCV's default, BORDER_REFLECT_101). */
export function filterF(src: F, k: number[], size: number): F {
  const { w, h, data } = src;
  const r = (size - 1) / 2;
  const out = new Float32Array(w * h);
  const tdy: number[] = [];
  const tdx: number[] = [];
  const tv: number[] = [];
  for (let a = 0; a < size; a++)
    for (let b = 0; b < size; b++)
      if (k[a * size + b] !== 0) {
        tdy.push(a - r);
        tdx.push(b - r);
        tv.push(k[a * size + b]);
      }
  const n = tv.length;
  const off = Int32Array.from(tdy.map((dy, i) => dy * w + tdx[i]));
  const wt = Float32Array.from(tv);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let s = 0;
      const i = y * w + x;
      if (y >= r && y < h - r && x >= r && x < w - r) {
        for (let t = 0; t < n; t++) s += wt[t] * data[i + off[t]];
      } else {
        for (let t = 0; t < n; t++) s += wt[t] * data[refl(y + tdy[t], h) * w + refl(x + tdx[t], w)];
      }
      out[i] = s;
    }
  return { w, h, data: out };
}

export const SOBEL_X = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
export const SOBEL_Y = [-1, -2, -1, 0, 0, 0, 1, 2, 1];
export const GAUSS3 = [1, 2, 1, 2, 4, 2, 1, 2, 1].map((v) => v / 16);
export const GAUSS5 = (() => {
  const g = [1, 4, 6, 4, 1];
  const out: number[] = [];
  for (const a of g) for (const b of g) out.push((a * b) / 256);
  return out;
})();

/** A sliding window of size k and stride s, with no padding: max, mean or a k x k kernel. */
export function poolF(src: F, k: number, s: number, mode: "max" | "avg"): F {
  const W = Math.floor((src.w - k) / s) + 1;
  const H = Math.floor((src.h - k) / s) + 1;
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let m = mode === "max" ? -Infinity : 0;
      for (let a = 0; a < k; a++)
        for (let b = 0; b < k; b++) {
          const v = src.data[(y * s + a) * src.w + x * s + b];
          if (mode === "max") m = v > m ? v : m;
          else m += v;
        }
      out[y * W + x] = mode === "max" ? m : m / (k * k);
    }
  return { w: W, h: H, data: out };
}

/** Correlation with zero padding p and stride s: the general convolution of a CNN layer. */
export function convStrideF(src: F, k: number[], size: number, p: number, s: number): F {
  const W = Math.floor((src.w + 2 * p - size) / s) + 1;
  const H = Math.floor((src.h + 2 * p - size) / s) + 1;
  const out = new Float32Array(Math.max(0, W * H));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let v = 0;
      for (let a = 0; a < size; a++) {
        const yy = y * s + a - p;
        if (yy < 0 || yy >= src.h) continue;
        for (let b = 0; b < size; b++) {
          const xx = x * s + b - p;
          if (xx < 0 || xx >= src.w) continue;
          v += k[a * size + b] * src.data[yy * src.w + xx];
        }
      }
      out[y * W + x] = v;
    }
  return { w: Math.max(0, W), h: Math.max(0, H), data: out };
}

export function relu(f: F): F {
  return { ...f, data: f.data.map((v) => (v > 0 ? v : 0)) };
}

// ---------- gradients and Canny ----------

export type Gradients = { gx: F; gy: F; mag: F; ang: F };

/** Sobel gradients, strength and unsigned direction in degrees (0 to 180). */
export function gradients(src: F): Gradients {
  return gradientsWith(src, SOBEL_X, SOBEL_Y);
}

/** The same with any two 3 x 3 kernels in place of Sobel x and y. */
export function gradientsWith(src: F, kx: number[], ky: number[]): Gradients {
  const gx = filterF(src, kx, 3);
  const gy = filterF(src, ky, 3);
  const n = src.w * src.h;
  const mag = new Float32Array(n);
  const ang = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    mag[i] = Math.hypot(gx.data[i], gy.data[i]);
    ang[i] = ((((Math.atan2(gy.data[i], gx.data[i]) * 180) / Math.PI) % 180) + 180) % 180;
  }
  return { gx, gy, mag: { ...src, data: mag }, ang: { ...src, data: ang } };
}

/** Direction as colour (hue) and strength as brightness. */
export function directionImg(g: Gradients): Img {
  let m = 0;
  for (const v of g.mag.data) m = Math.max(m, v);
  const out = blank(g.mag.w, g.mag.h, 3);
  for (let i = 0; i < g.mag.data.length; i++) {
    const t = m > 0 ? Math.min(1, (1.6 * g.mag.data[i]) / m) : 0;
    const [r, gg, b] = hue(g.ang.data[i] / 180);
    out.data[3 * i] = r * t;
    out.data[3 * i + 1] = gg * t;
    out.data[3 * i + 2] = b * t;
  }
  return out;
}

export function hue(h: number): [number, number, number] {
  const h6 = (((h % 1) + 1) % 1) * 6;
  const x = 255 * (1 - Math.abs((h6 % 2) - 1));
  if (h6 < 1) return [255, x, 0];
  if (h6 < 2) return [x, 255, 0];
  if (h6 < 3) return [0, 255, x];
  if (h6 < 4) return [0, x, 255];
  if (h6 < 5) return [x, 0, 255];
  return [255, 0, x];
}

/** Direction rounded to 0, 45, 90 or 135 degrees, as Canny does. */
export function quantize(a: number) {
  return a < 22.5 || a >= 157.5 ? 0 : a < 67.5 ? 45 : a < 112.5 ? 90 : 135;
}

/** One step across the edge (along the gradient) for each rounded direction: [dy, dx]. */
export const ACROSS: Record<number, [number, number]> = { 0: [0, 1], 45: [1, 1], 90: [1, 0], 135: [1, -1] };

/** Non-maximum suppression: keep a pixel only if it beats its two neighbours along the gradient. */
export function nms(g: Gradients): F {
  const { w, h } = g.mag;
  const M = g.mag.data;
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const [dy, dx] = ACROSS[quantize(g.ang.data[i])];
      const inside = (yy: number, xx: number) => yy >= 0 && yy < h && xx >= 0 && xx < w;
      const p = inside(y + dy, x + dx) ? M[(y + dy) * w + x + dx] : 0;
      const q = inside(y - dy, x - dx) ? M[(y - dy) * w + x - dx] : 0;
      out[i] = M[i] >= p && M[i] > q ? M[i] : 0;
    }
  return { w, h, data: out };
}

/** Two thresholds and hysteresis: 2 = edge, 1 = weak and dropped, 0 = nothing. Returns the classes and the edges. */
export function hysteresis(thin: F, low: number, high: number): { cls: Uint8Array; edge: Uint8Array } {
  const { w, h, data } = thin;
  const cls = new Uint8Array(w * h);
  const edge = new Uint8Array(w * h);
  const stack: number[] = [];
  for (let i = 0; i < data.length; i++) {
    cls[i] = data[i] >= high ? 2 : data[i] >= low ? 1 : 0;
    if (cls[i] === 2) {
      edge[i] = 1;
      stack.push(i);
    }
  }
  while (stack.length) {
    const i = stack.pop()!;
    const y = Math.floor(i / w);
    const x = i - y * w;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const yy = y + dy;
        const xx = x + dx;
        if (yy < 0 || yy >= h || xx < 0 || xx >= w) continue;
        const j = yy * w + xx;
        if (!edge[j] && cls[j] === 1) {
          edge[j] = 1;
          stack.push(j);
        }
      }
  }
  return { cls, edge };
}

// ---------- Harris ----------

/** The Harris response R = det M - k trace(M)^2 with a 5 x 5 Gaussian window, at every pixel. */
export function harris(src: F, k = 0.05): F {
  const gx = filterF(src, SOBEL_X, 3);
  const gy = filterF(src, SOBEL_Y, 3);
  const n = src.w * src.h;
  const xx = new Float32Array(n);
  const xy = new Float32Array(n);
  const yy = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    xx[i] = gx.data[i] * gx.data[i];
    xy[i] = gx.data[i] * gy.data[i];
    yy[i] = gy.data[i] * gy.data[i];
  }
  // the 5 x 5 Gaussian as a row pass and a column pass: 10 taps per pixel instead of 25
  const g5 = [1, 4, 6, 4, 1].map((v) => v / 16);
  const row = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...g5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const col = [0, 0, g5[0], 0, 0, 0, 0, g5[1], 0, 0, 0, 0, g5[2], 0, 0, 0, 0, g5[3], 0, 0, 0, 0, g5[4], 0, 0];
  const sep = (d: Float32Array) => filterF(filterF({ ...src, data: d }, row, 5), col, 5).data;
  const a = sep(xx);
  const b = sep(xy);
  const c = sep(yy);
  const R = new Float32Array(n);
  for (let i = 0; i < n; i++) R[i] = a[i] * c[i] - b[i] * b[i] - k * (a[i] + c[i]) ** 2;
  return { w: src.w, h: src.h, data: R };
}

/** Local maxima above a share of the strongest response, at most `max` of them. */
export function peaks(R: F, share: number, max = 200, radius = 3): { x: number; y: number; v: number }[] {
  let top = 0;
  for (const v of R.data) top = Math.max(top, v);
  const t = top * share;
  const out: { x: number; y: number; v: number }[] = [];
  const { w, h, data } = R;
  for (let y = radius; y < h - radius; y++)
    for (let x = radius; x < w - radius; x++) {
      const v = data[y * w + x];
      if (v <= t || v <= 0) continue;
      let best = true;
      for (let dy = -radius; dy <= radius && best; dy++) for (let dx = -radius; dx <= radius; dx++) if (data[(y + dy) * w + x + dx] > v) {
        best = false;
        break;
      }
      if (best) out.push({ x, y, v });
    }
  return out.sort((p, q) => q.v - p.v).slice(0, max);
}

// ---------- HOG ----------

/** 9-bin histograms of unsigned gradient directions per cell (one pixel, one bin, as in the lesson). */
export function hogCells(src: F, cell: number) {
  const g = gradients(src);
  const ncx = Math.floor(src.w / cell);
  const ncy = Math.floor(src.h / cell);
  const hist = new Float32Array(ncx * ncy * 9);
  for (let y = 0; y < ncy * cell; y++)
    for (let x = 0; x < ncx * cell; x++) {
      const i = y * src.w + x;
      const bin = Math.min(8, Math.floor(g.ang.data[i] / 20));
      hist[(Math.floor(y / cell) * ncx + Math.floor(x / cell)) * 9 + bin] += g.mag.data[i];
    }
  return { ncx, ncy, hist };
}

// ---------- LBP ----------

/** Neighbour offsets in the lesson's order: top-left first (the most significant bit), then clockwise. */
export const LBP_ORDER: [number, number][] = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
];

export function lbpImage(src: Img): { img: Img; hist: number[] } {
  const { w, h, data } = src;
  const out = blank(w, h, 1);
  const hist = Array(256).fill(0);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const c = data[y * w + x];
      let code = 0;
      for (let p = 0; p < 8; p++) {
        const [dy, dx] = LBP_ORDER[p];
        if (data[(y + dy) * w + x + dx] >= c) code |= 1 << (7 - p);
      }
      out.data[y * w + x] = code;
      hist[code]++;
    }
  return { img: out, hist };
}

// ---------- integral image ----------

/** S with one extra row and column of zeros on top and left: S[(y + 1) * (w + 1) + x + 1] = sum of I[0..y][0..x]. */
export function integral(src: Img): { S: Float64Array; w: number; h: number } {
  const { w, h, data } = src;
  const W = w + 1;
  const S = new Float64Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += data[y * w + x];
      S[(y + 1) * W + x + 1] = S[y * W + x + 1] + row;
    }
  }
  return { S, w, h };
}

/** The sum of the rectangle x0..x1-1, y0..y1-1 from 4 lookups. */
export function rectSum(ii: { S: Float64Array; w: number }, x0: number, y0: number, x1: number, y1: number) {
  const W = ii.w + 1;
  return ii.S[y1 * W + x1] - ii.S[y0 * W + x1] - ii.S[y1 * W + x0] + ii.S[y0 * W + x0];
}

/** A two-rectangle Haar feature (top half minus bottom half) of a window of size ww x wh at every position. */
export function haarMap(src: Img, ww: number, wh: number): F {
  const ii = integral(src);
  const W = src.w - ww + 1;
  const H = src.h - wh + 1;
  const half = Math.floor(wh / 2);
  const out = new Float32Array(Math.max(0, W * H));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) out[y * W + x] = (rectSum(ii, x, y, x + ww, y + half) - rectSum(ii, x, y + half, x + ww, y + 2 * half)) / (ww * half);
  return { w: Math.max(0, W), h: Math.max(0, H), data: out };
}

// ---------- template matching ----------

/** Normalized cross-correlation of a template at every position with stride s: from -1 to 1. */
export function nccMap(src: F, tpl: F, s: number): F {
  const n = tpl.w * tpl.h;
  let tm = 0;
  for (const v of tpl.data) tm += v;
  tm /= n;
  const t = new Float32Array(n);
  let tn = 0;
  for (let i = 0; i < n; i++) {
    t[i] = tpl.data[i] - tm;
    tn += t[i] * t[i];
  }
  tn = Math.sqrt(tn);
  const W = Math.floor((src.w - tpl.w) / s) + 1;
  const H = Math.floor((src.h - tpl.h) / s) + 1;
  const out = new Float32Array(Math.max(0, W * H));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let sum = 0;
      let sq = 0;
      let dot = 0;
      for (let a = 0; a < tpl.h; a++) {
        const row = (y * s + a) * src.w + x * s;
        for (let b = 0; b < tpl.w; b++) {
          const v = src.data[row + b];
          sum += v;
          sq += v * v;
          dot += v * t[a * tpl.w + b];
        }
      }
      const varI = sq - (sum * sum) / n;
      out[y * W + x] = varI > 1e-6 && tn > 1e-6 ? dot / (Math.sqrt(varI) * tn) : 0;
    }
  return { w: Math.max(0, W), h: Math.max(0, H), data: out };
}

export function cropF(src: F, x0: number, y0: number, w: number, h: number): F {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = src.data[(y0 + y) * src.w + x0 + x];
  return { w, h, data: out };
}

/** A heat map: blue for low, yellow for high, from lo to hi. */
export function heat(f: F, lo: number, hi: number): Img {
  const out = blank(f.w, f.h, 3);
  for (let i = 0; i < f.data.length; i++) {
    const t = Math.min(1, Math.max(0, (f.data[i] - lo) / (hi - lo || 1)));
    out.data[3 * i] = 20 + 235 * Math.min(1, t * 1.6);
    out.data[3 * i + 1] = 20 + 200 * t * t;
    out.data[3 * i + 2] = 90 + 60 * (1 - t) - 80 * t;
  }
  return out;
}

/** Nearest-neighbour enlargement by an integer factor, to show small maps with visible pixels. */
export function upscale(img: Img, f: number): Img {
  const out = blank(img.w * f, img.h * f, img.c);
  for (let y = 0; y < out.h; y++)
    for (let x = 0; x < out.w; x++) {
      const s = (Math.floor(y / f) * img.w + Math.floor(x / f)) * img.c;
      const o = (y * out.w + x) * img.c;
      for (let c = 0; c < img.c; c++) out.data[o + c] = img.data[s + c];
    }
  return out;
}

/** A copy of an RGB (or grey) image with rectangles drawn on it. */
export function withBoxes(img: Img, boxes: { x: number; y: number; w: number; h: number; color: [number, number, number] }[], t = 2): Img {
  const src = img.c === 3 ? img : (() => {
    const o = blank(img.w, img.h, 3);
    for (let i = 0; i < img.w * img.h; i++) o.data[3 * i] = o.data[3 * i + 1] = o.data[3 * i + 2] = img.data[i];
    return o;
  })();
  const out: Img = { ...src, data: new Uint8ClampedArray(src.data) };
  const put = (x: number, y: number, c: [number, number, number]) => {
    if (x < 0 || y < 0 || x >= out.w || y >= out.h) return;
    const o = (y * out.w + x) * 3;
    out.data[o] = c[0];
    out.data[o + 1] = c[1];
    out.data[o + 2] = c[2];
  };
  for (const b of boxes)
    for (let k = 0; k < t; k++) {
      for (let x = b.x - k; x <= b.x + b.w - 1 + k; x++) {
        put(x, b.y - k, b.color);
        put(x, b.y + b.h - 1 + k, b.color);
      }
      for (let y = b.y - k; y <= b.y + b.h - 1 + k; y++) {
        put(b.x - k, y, b.color);
        put(b.x + b.w - 1 + k, y, b.color);
      }
    }
  return out;
}
