// Small image-processing library in plain TypeScript, modelled on the OpenCV functions of the lesson.
// Images are 8-bit, row-major, with 1 (gray) or 3 (RGB) channels. All functions are pure.
import { hueIn, rgbToHsv } from "./color";

export type Img = { w: number; h: number; c: 1 | 3; data: Uint8ClampedArray };

export function blank(w: number, h: number, c: 1 | 3): Img {
  return { w, h, c, data: new Uint8ClampedArray(w * h * c) };
}

/** cv2.cvtColor(..., COLOR_BGR2GRAY): Y = 0.299 R + 0.587 G + 0.114 B, rounded. */
export function toGray(img: Img): Img {
  if (img.c === 1) return img;
  const out = blank(img.w, img.h, 1);
  const d = img.data;
  for (let i = 0, j = 0; i < out.data.length; i++, j += 3) {
    out.data[i] = Math.round(0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]);
  }
  return out;
}

export function grayToRgb(img: Img): Img {
  if (img.c === 3) return img;
  const out = blank(img.w, img.h, 3);
  for (let i = 0; i < img.data.length; i++) {
    const v = img.data[i];
    out.data[3 * i] = v;
    out.data[3 * i + 1] = v;
    out.data[3 * i + 2] = v;
  }
  return out;
}

/** OpenCV's default border: mirror without repeating the edge pixel (gfedcb|abcdefgh|gfedcba). */
function reflect101(i: number, n: number) {
  if (n === 1) return 0;
  while (i < 0 || i >= n) i = i < 0 ? -i : 2 * n - 2 - i;
  return i;
}

const clampIdx = (i: number, n: number) => (i < 0 ? 0 : i >= n ? n - 1 : i);

/** The sigma OpenCV uses when you pass sigma = 0 to GaussianBlur. */
export function sigmaForSize(k: number) {
  return 0.3 * ((k - 1) * 0.5 - 1) + 0.8;
}

// For sizes up to 7 with sigma 0, OpenCV uses these fixed kernels instead of the formula.
const SMALL_GAUSS: Record<number, number[]> = {
  1: [1],
  3: [0.25, 0.5, 0.25],
  5: [0.0625, 0.25, 0.375, 0.25, 0.0625],
  7: [0.03125, 0.109375, 0.21875, 0.28125, 0.21875, 0.109375, 0.03125],
};

function gaussian1d(k: number) {
  if (SMALL_GAUSS[k]) return SMALL_GAUSS[k];
  const s = sigmaForSize(k);
  const r = (k - 1) / 2;
  const w: number[] = [];
  let sum = 0;
  for (let i = -r; i <= r; i++) {
    const v = Math.exp(-(i * i) / (2 * s * s));
    w.push(v);
    sum += v;
  }
  return w.map((v) => v / sum);
}

/** cv2.GaussianBlur(img, (k, k), 0): two 1D passes, rows then columns. */
export function gaussianBlur(img: Img, k: number): Img {
  const { w, h, c } = img;
  const kern = gaussian1d(k);
  const r = (k - 1) / 2;
  const tmp = new Float32Array(w * h * c);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let ch = 0; ch < c; ch++) {
        let s = 0;
        for (let i = -r; i <= r; i++) s += kern[i + r] * img.data[(y * w + reflect101(x + i, w)) * c + ch];
        tmp[(y * w + x) * c + ch] = s;
      }
    }
  }
  const out = blank(w, h, c);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let ch = 0; ch < c; ch++) {
        let s = 0;
        for (let i = -r; i <= r; i++) s += kern[i + r] * tmp[(reflect101(y + i, h) * w + x) * c + ch];
        out.data[(y * w + x) * c + ch] = Math.round(s);
      }
    }
  }
  return out;
}

/** cv2.medianBlur(img, k): the middle value of each k x k window (sliding histogram per row). */
export function medianBlur(img: Img, k: number): Img {
  const { w, h, c } = img;
  const r = (k - 1) / 2;
  const half = (k * k + 1) / 2;
  const out = blank(w, h, c);
  const hist = new Int32Array(256);
  for (let ch = 0; ch < c; ch++) {
    for (let y = 0; y < h; y++) {
      hist.fill(0);
      for (let dy = -r; dy <= r; dy++) {
        const yy = clampIdx(y + dy, h);
        for (let dx = -r; dx <= r; dx++) hist[img.data[(yy * w + clampIdx(dx, w)) * c + ch]]++;
      }
      for (let x = 0; x < w; x++) {
        if (x > 0) {
          const xOut = clampIdx(x - r - 1, w);
          const xIn = clampIdx(x + r, w);
          for (let dy = -r; dy <= r; dy++) {
            const yy = clampIdx(y + dy, h);
            hist[img.data[(yy * w + xOut) * c + ch]]--;
            hist[img.data[(yy * w + xIn) * c + ch]]++;
          }
        }
        let acc = 0;
        let v = 0;
        for (; v < 256; v++) {
          acc += hist[v];
          if (acc >= half) break;
        }
        out.data[(y * w + x) * c + ch] = v;
      }
    }
  }
  return out;
}

/** cv2.threshold(gray, t, 255, THRESH_BINARY): 255 where the pixel is greater than t. */
export function threshold(gray: Img, t: number): Img {
  const out = blank(gray.w, gray.h, 1);
  for (let i = 0; i < out.data.length; i++) out.data[i] = gray.data[i] > t ? 255 : 0;
  return out;
}

/** Otsu's method: the threshold that maximizes the variance between the two classes. */
export function otsu(gray: Img): number {
  const hist = new Float64Array(256);
  for (let i = 0; i < gray.data.length; i++) hist[gray.data[i]]++;
  const n = gray.data.length;
  let mu = 0;
  for (let i = 0; i < 256; i++) mu += (i * hist[i]) / n;
  let q1 = 0;
  let sum1 = 0;
  let best = 0;
  let bestT = 0;
  for (let i = 0; i < 256; i++) {
    q1 += hist[i] / n;
    sum1 += (i * hist[i]) / n;
    if (q1 < 1e-12 || q1 > 1 - 1e-12) continue;
    const mu1 = sum1 / q1;
    const mu2 = (mu - sum1) / (1 - q1);
    const between = q1 * (1 - q1) * (mu1 - mu2) * (mu1 - mu2);
    if (between > best) {
      best = between;
      bestT = i;
    }
  }
  return bestT;
}

/**
 * cv2.adaptiveThreshold(gray, 255, ADAPTIVE_THRESH_MEAN_C, THRESH_BINARY, block, C):
 * white where the pixel is above the mean of its block x block neighbourhood minus C.
 */
export function adaptiveMean(gray: Img, block: number, C: number): Img {
  const { w, h } = gray;
  const r = (block - 1) / 2;
  // integral image with replicated borders, padded by r on each side
  const pw = w + 2 * r;
  const ph = h + 2 * r;
  const integ = new Float64Array((pw + 1) * (ph + 1));
  for (let y = 0; y < ph; y++) {
    let rowSum = 0;
    const sy = clampIdx(y - r, h);
    for (let x = 0; x < pw; x++) {
      rowSum += gray.data[sy * w + clampIdx(x - r, w)];
      integ[(y + 1) * (pw + 1) + x + 1] = integ[y * (pw + 1) + x + 1] + rowSum;
    }
  }
  const out = blank(w, h, 1);
  const area = block * block;
  const delta = Math.ceil(C);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const x0 = x;
      const y0 = y;
      const x1 = x + block;
      const y1 = y + block;
      const s = integ[y1 * (pw + 1) + x1] - integ[y0 * (pw + 1) + x1] - integ[y1 * (pw + 1) + x0] + integ[y0 * (pw + 1) + x0];
      const mean = Math.round(s / area);
      out.data[y * w + x] = gray.data[y * w + x] - mean > -delta ? 255 : 0;
    }
  }
  return out;
}

/** cv2.Canny(gray, low, high): Sobel gradients (L1 strength), thin to 1 pixel, then two thresholds. */
export function canny(gray: Img, low: number, high: number): Img {
  const { w, h } = gray;
  const d = gray.data;
  const at = (x: number, y: number) => d[clampIdx(y, h) * w + clampIdx(x, w)];
  const mag = new Float32Array(w * h);
  const gxs = new Float32Array(w * h);
  const gys = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
      const gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
      const i = y * w + x;
      gxs[i] = gx;
      gys[i] = gy;
      mag[i] = Math.abs(gx) + Math.abs(gy);
    }
  }
  const TAN22 = 0.41421356;
  const TAN67 = 2.41421356;
  const m = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : mag[y * w + x]);
  // 0: not an edge, 1: weak candidate, 2: strong edge
  const state = new Uint8Array(w * h);
  const stack: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const v = mag[i];
      if (v <= low) continue;
      const ax = Math.abs(gxs[i]);
      const ay = Math.abs(gys[i]);
      let a: number, b: number;
      if (ay <= ax * TAN22) {
        a = m(x - 1, y);
        b = m(x + 1, y);
      } else if (ay > ax * TAN67) {
        a = m(x, y - 1);
        b = m(x, y + 1);
      } else if (gxs[i] * gys[i] > 0) {
        a = m(x - 1, y - 1);
        b = m(x + 1, y + 1);
      } else {
        a = m(x + 1, y - 1);
        b = m(x - 1, y + 1);
      }
      if (v > a && v >= b) {
        if (v > high) {
          state[i] = 2;
          stack.push(i);
        } else state[i] = 1;
      }
    }
  }
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % w;
    const y = (i - x) / w;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const j = yy * w + xx;
        if (state[j] === 1) {
          state[j] = 2;
          stack.push(j);
        }
      }
    }
  }
  const out = blank(w, h, 1);
  for (let i = 0; i < out.data.length; i++) out.data[i] = state[i] === 2 ? 255 : 0;
  return out;
}

export type Shape = "rect" | "ellipse" | "cross";

/** cv2.getStructuringElement(shape, (k, k)) as a k x k array of 0 and 1. */
export function structuringElement(shape: Shape, k: number): number[] {
  const r = Math.floor(k / 2);
  const out: number[] = [];
  for (let i = 0; i < k; i++) {
    let j1 = 0;
    let j2 = 0;
    if (shape === "rect" || (shape === "cross" && i === r)) j2 = k;
    else if (shape === "cross") {
      j1 = r;
      j2 = r + 1;
    } else {
      const dy = i - r;
      if (Math.abs(dy) <= r) {
        const dx = r ? Math.round(r * Math.sqrt((r * r - dy * dy) / (r * r))) : 0;
        j1 = Math.max(r - dx, 0);
        j2 = Math.min(r + dx + 1, k);
      }
    }
    for (let j = 0; j < k; j++) out.push(j >= j1 && j < j2 ? 1 : 0);
  }
  return out;
}

/** Erosion (min) or dilation (max) under the structuring element. Pixels outside the image are ignored. */
export function morph(img: Img, se: number[], k: number, op: "erode" | "dilate", iterations = 1): Img {
  let cur = img;
  const r = (k - 1) / 2;
  const offs: [number, number][] = [];
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) if (se[i * k + j]) offs.push([j - r, i - r]);
  const erode = op === "erode";
  for (let it = 0; it < iterations; it++) {
    const { w, h, c } = cur;
    const src = cur.data;
    const out = blank(w, h, c);
    const flat = Int32Array.from(offs.map(([dx, dy]) => (dy * w + dx) * c));
    const n = flat.length;
    for (let y = 0; y < h; y++) {
      const innerY = y >= r && y < h - r;
      for (let x = 0; x < w; x++) {
        const base = (y * w + x) * c;
        if (innerY && x >= r && x < w - r) {
          for (let ch = 0; ch < c; ch++) {
            let v = erode ? 255 : 0;
            const b = base + ch;
            if (erode) {
              for (let q = 0; q < n; q++) {
                const p = src[b + flat[q]];
                if (p < v) v = p;
              }
            } else {
              for (let q = 0; q < n; q++) {
                const p = src[b + flat[q]];
                if (p > v) v = p;
              }
            }
            out.data[b] = v;
          }
          continue;
        }
        for (let ch = 0; ch < c; ch++) {
          let v = erode ? 255 : 0;
          for (const [dx, dy] of offs) {
            const xx = x + dx;
            const yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            const p = src[(yy * w + xx) * c + ch];
            if (erode ? p < v : p > v) v = p;
          }
          out.data[base + ch] = v;
        }
      }
    }
    cur = out;
  }
  return cur;
}

export function invert(img: Img): Img {
  const out = blank(img.w, img.h, img.c);
  for (let i = 0; i < out.data.length; i++) out.data[i] = 255 - img.data[i];
  return out;
}

export type Component = { area: number; x0: number; y0: number; x1: number; y1: number; label: number };

/** cv2.connectedComponentsWithStats(img, connectivity=8): every non-zero pixel is foreground. */
export function components(gray: Img): { labels: Int32Array; comps: Component[] } {
  const { w, h } = gray;
  const labels = new Int32Array(w * h);
  const comps: Component[] = [];
  const stack: number[] = [];
  let next = 0;
  for (let s = 0; s < w * h; s++) {
    if (!gray.data[s] || labels[s]) continue;
    next++;
    const comp: Component = { area: 0, x0: w, y0: h, x1: -1, y1: -1, label: next };
    labels[s] = next;
    stack.push(s);
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w;
      const y = (i - x) / w;
      comp.area++;
      if (x < comp.x0) comp.x0 = x;
      if (x > comp.x1) comp.x1 = x;
      if (y < comp.y0) comp.y0 = y;
      if (y > comp.y1) comp.y1 = y;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const j = yy * w + xx;
          if (gray.data[j] && !labels[j]) {
            labels[j] = next;
            stack.push(j);
          }
        }
      }
    }
    comps.push(comp);
  }
  return { labels, comps };
}

/** Draws a rectangle outline into an RGB image (changes it in place). */
export function drawRect(img: Img, x0: number, y0: number, x1: number, y1: number, color: [number, number, number], t = 2) {
  const { w, h } = img;
  const put = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const o = (y * w + x) * 3;
    img.data[o] = color[0];
    img.data[o + 1] = color[1];
    img.data[o + 2] = color[2];
  };
  for (let k = 0; k < t; k++) {
    for (let x = x0 - k; x <= x1 + k; x++) {
      put(x, y0 - k);
      put(x, y1 + k);
    }
    for (let y = y0 - k; y <= y1 + k; y++) {
      put(x0 - k, y);
      put(x1 + k, y);
    }
  }
}

export function countWhite(img: Img) {
  let n = 0;
  for (let i = 0; i < img.data.length; i++) if (img.data[i]) n++;
  return n;
}

// ---------------------------------------------------------------------------------------------
// Added for the Image lab of the playground: more filters, edges, colour masks, lines and warps.
// Same conventions: 8-bit images in, 8-bit images out, pure functions.
// ---------------------------------------------------------------------------------------------

/** How a filter reads pixels outside the image: OpenCV's BORDER_REFLECT_101, BORDER_REPLICATE or BORDER_CONSTANT (0). */
export type BorderMode = "reflect101" | "replicate" | "constant";

/** Index of the source pixel for positions -r .. n + r - 1 (stored at i + r); -1 means "outside, use 0". */
function borderTable(n: number, r: number, mode: BorderMode): Int32Array {
  const t = new Int32Array(n + 2 * r);
  for (let i = -r; i < n + r; i++) {
    let j = i;
    if (i < 0 || i >= n) j = mode === "constant" ? -1 : mode === "replicate" ? clampIdx(i, n) : reflect101(i, n);
    t[i + r] = j;
  }
  return t;
}

/** OpenCV's cvRound: the nearest integer, halves go to the even neighbour. */
export function cvRound(v: number) {
  const r = Math.round(v);
  return r - v === 0.5 && r % 2 !== 0 ? r - 1 : r;
}

/** Float results back to 8 bits like saturate_cast<uchar>: round half to even, clip to 0..255. */
export function saturateImg(f: Float32Array, w: number, h: number, c: 1 | 3): Img {
  // Uint8ClampedArray rounds half to even and clips, exactly like saturate_cast
  return { w, h, c, data: Uint8ClampedArray.from(f) };
}

/** cv2.convertScaleAbs: |alpha v + beta|, rounded and clipped to 0..255. */
export function convertScaleAbs(f: Float32Array, w: number, h: number, c: 1 | 3, alpha = 1, beta = 0): Img {
  const out = blank(w, h, c);
  for (let i = 0; i < f.length; i++) out.data[i] = Math.abs(alpha * f[i] + beta);
  return out;
}

/** cv2.normalize(f, None, 0, 255, cv2.NORM_MINMAX, cv2.CV_8U): stretches the values to 0..255. */
export function normalizeMinMax(f: Float32Array, w: number, h: number, c: 1 | 3): Img {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < f.length; i++) {
    if (f[i] < lo) lo = f[i];
    if (f[i] > hi) hi = f[i];
  }
  const s = hi > lo ? 255 / (hi - lo) : 0;
  const out = blank(w, h, c);
  for (let i = 0; i < f.length; i++) out.data[i] = (f[i] - lo) * s;
  return out;
}

/** Separable correlation: kx along the rows, then ky along the columns. Float result, every channel. */
export function sepFilterF(img: Img, kx: ArrayLike<number>, ky: ArrayLike<number>, border: BorderMode = "reflect101"): Float32Array {
  const { w, h, c } = img;
  const nx = kx.length;
  const ny = ky.length;
  const tx = borderTable(w, (nx - 1) / 2, border);
  const ty = borderTable(h, (ny - 1) / 2, border);
  const src = img.data;
  const tmp = new Float32Array(w * h * c);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const o = (row + x) * c;
      for (let ch = 0; ch < c; ch++) {
        let s = 0;
        for (let i = 0; i < nx; i++) {
          const xi = tx[x + i];
          if (xi >= 0) s += kx[i] * src[(row + xi) * c + ch];
        }
        tmp[o + ch] = s;
      }
    }
  }
  const out = new Float32Array(w * h * c);
  const rowLen = w * c;
  for (let y = 0; y < h; y++) {
    const o = y * rowLen;
    for (let i = 0; i < ny; i++) {
      const yi = ty[y + i];
      if (yi < 0) continue;
      const kv = ky[i];
      if (kv === 0) continue;
      const so = yi * rowLen;
      for (let j = 0; j < rowLen; j++) out[o + j] += kv * tmp[so + j];
    }
  }
  return out;
}

/** cv2.filter2D with a k x k kernel (correlation, anchor in the centre). Float result, every channel. */
export function filter2DF(img: Img, kernel: ArrayLike<number>, k: number, border: BorderMode = "reflect101"): Float32Array {
  const { w, h, c } = img;
  const r = (k - 1) / 2;
  const tx = borderTable(w, r, border);
  const ty = borderTable(h, r, border);
  const taps: [number, number, number][] = [];
  for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) if (kernel[a * k + b] !== 0) taps.push([a, b, kernel[a * k + b]]);
  const src = img.data;
  const out = new Float32Array(w * h * c);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * c;
      for (let ch = 0; ch < c; ch++) {
        let s = 0;
        for (const [a, b, v] of taps) {
          const yy = ty[y + a];
          const xx = tx[x + b];
          if (yy >= 0 && xx >= 0) s += v * src[(yy * w + xx) * c + ch];
        }
        out[o + ch] = s;
      }
    }
  }
  return out;
}

/** cv2.getGaussianKernel(k, sigma): the fixed small kernels when sigma <= 0 and k <= 7, else the formula. */
export function gaussianKernel1d(k: number, sigma: number): number[] {
  if (sigma <= 0) return gaussian1d(k);
  const r = (k - 1) / 2;
  const w: number[] = [];
  let sum = 0;
  for (let i = -r; i <= r; i++) {
    const v = Math.exp(-(i * i) / (2 * sigma * sigma));
    w.push(v);
    sum += v;
  }
  return w.map((v) => v / sum);
}

/** The kernel size OpenCV picks for an 8-bit image when you pass (0, 0) and a sigma. */
export function sizeForSigma(sigma: number) {
  return Math.max(1, cvRound(sigma * 3 * 2 + 1) | 1);
}

/** cv2.GaussianBlur(img, (k, k), sigma). k = 0 picks the size from sigma; sigma = 0 picks sigma from k. */
export function gaussianBlurSigma(img: Img, k: number, sigma: number, border: BorderMode = "reflect101"): Img {
  if (k <= 0) k = sizeForSigma(sigma);
  if (sigma <= 0 && border === "reflect101") return gaussianBlur(img, k);
  const kern = gaussianKernel1d(k, sigma);
  return saturateImg(sepFilterF(img, kern, kern, border), img.w, img.h, img.c);
}

/** cv2.blur(img, (k, k)): the plain average of each k x k window. */
export function boxBlur(img: Img, k: number): Img {
  const kern = new Array(k).fill(1 / k);
  return saturateImg(sepFilterF(img, kern, kern), img.w, img.h, img.c);
}

/**
 * cv2.bilateralFilter(img, d, sigmaColor, sigmaSpace): a weighted average where a neighbour counts
 * less when it is far away (space) or has a different colour (sum of the channel differences).
 */
export function bilateral(img: Img, d: number, sigmaColor: number, sigmaSpace: number): Img {
  const { w, h, c } = img;
  const sc = sigmaColor <= 0 ? 1 : sigmaColor;
  const ss = sigmaSpace <= 0 ? 1 : sigmaSpace;
  const radius = Math.max(1, d <= 0 ? cvRound(ss * 1.5) : Math.floor(d / 2));
  const colorW = new Float32Array(c * 256);
  for (let i = 0; i < colorW.length; i++) colorW[i] = Math.exp((-0.5 * i * i) / (sc * sc));
  const offs: number[] = [];
  const spaceW: number[] = [];
  for (let i = -radius; i <= radius; i++) {
    for (let j = -radius; j <= radius; j++) {
      const r = Math.sqrt(i * i + j * j);
      if (r > radius) continue;
      offs.push(i, j);
      spaceW.push(Math.exp((-0.5 * r * r) / (ss * ss)));
    }
  }
  const tx = borderTable(w, radius, "reflect101");
  const ty = borderTable(h, radius, "reflect101");
  const src = img.data;
  const out = blank(w, h, c);
  const n = spaceW.length;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * c;
      if (c === 1) {
        const v0 = src[o];
        let sum = 0;
        let wsum = 0;
        for (let q = 0; q < n; q++) {
          const v = src[ty[y + offs[2 * q] + radius] * w + tx[x + offs[2 * q + 1] + radius]];
          const wt = spaceW[q] * colorW[Math.abs(v - v0)];
          sum += v * wt;
          wsum += wt;
        }
        out.data[o] = sum / wsum;
      } else {
        const r0 = src[o];
        const g0 = src[o + 1];
        const b0 = src[o + 2];
        let sr = 0;
        let sg = 0;
        let sb = 0;
        let wsum = 0;
        for (let q = 0; q < n; q++) {
          const p = (ty[y + offs[2 * q] + radius] * w + tx[x + offs[2 * q + 1] + radius]) * 3;
          const r = src[p];
          const g = src[p + 1];
          const b = src[p + 2];
          const wt = spaceW[q] * colorW[Math.abs(r - r0) + Math.abs(g - g0) + Math.abs(b - b0)];
          sr += r * wt;
          sg += g * wt;
          sb += b * wt;
          wsum += wt;
        }
        out.data[o] = sr / wsum;
        out.data[o + 1] = sg / wsum;
        out.data[o + 2] = sb / wsum;
      }
    }
  }
  return out;
}

/**
 * Unsharp mask: blurred = cv2.GaussianBlur(img, (0, 0), sigma), then
 * cv2.addWeighted(img, 1 + amount, blurred, -amount, 0): the image plus amount times its fine detail.
 */
export function unsharpMask(img: Img, sigma: number, amount: number): Img {
  const blurred = gaussianBlurSigma(img, 0, sigma);
  const out = blank(img.w, img.h, img.c);
  for (let i = 0; i < out.data.length; i++) out.data[i] = (1 + amount) * img.data[i] - amount * blurred.data[i];
  return out;
}

/** cv2.Sobel(gray, cv2.CV_64F, dx, dy, ksize=3), or cv2.Scharr when scharr is true. Float result. */
export function sobelF(img: Img, dx: 0 | 1, dy: 0 | 1, scharr = false): Float32Array {
  const deriv = [-1, 0, 1];
  const smooth = scharr ? [3, 10, 3] : [1, 2, 1];
  return sepFilterF(img, dx ? deriv : smooth, dy ? deriv : smooth);
}

/** cv2.Laplacian(gray, cv2.CV_64F, ksize=1 or 3). Float result. */
export function laplacianF(img: Img, ksize: 1 | 3): Float32Array {
  const k = ksize === 1 ? [0, 1, 0, 1, -4, 1, 0, 1, 0] : [2, 0, 2, 0, -8, 0, 2, 0, 2];
  return filter2DF(img, k, 3);
}

/** cv2.threshold with THRESH_BINARY (255 above t) or THRESH_BINARY_INV (255 at or below t). */
export function thresholdBinary(gray: Img, t: number, inverse: boolean): Img {
  const out = threshold(gray, t);
  if (inverse) for (let i = 0; i < out.data.length; i++) out.data[i] = 255 - out.data[i];
  return out;
}

/**
 * cv2.adaptiveThreshold(gray, 255, ADAPTIVE_THRESH_GAUSSIAN_C, THRESH_BINARY, block, C): like the mean
 * version, but the local mean is a Gaussian-weighted one (GaussianBlur with sigma 0, replicated border).
 */
export function adaptiveGaussian(gray: Img, block: number, C: number): Img {
  const kern = gaussian1d(block);
  const mean = saturateImg(sepFilterF(gray, kern, kern, "replicate"), gray.w, gray.h, 1);
  const out = blank(gray.w, gray.h, 1);
  const delta = Math.ceil(C);
  for (let i = 0; i < out.data.length; i++) out.data[i] = gray.data[i] - mean.data[i] > -delta ? 255 : 0;
  return out;
}

/**
 * Running min (or max) of every run of `len` values along a row, starting at each position: van Herk's
 * method, 3 comparisons per value whatever the length. out[i] = min(row[i .. i + len - 1]).
 */
function runningExtreme(row: Uint8Array, n: number, len: number, erode: boolean, g: Uint8Array, hh: Uint8Array, out: Uint8Array) {
  // for dilation, work on 255 - v so that one min routine serves both
  const flipV = erode ? 0 : 255;
  for (let b = 0; b < n; b += len) {
    const e = b + len < n ? b + len : n;
    let m = row[b] ^ flipV;
    g[b] = m;
    for (let i = b + 1; i < e; i++) {
      const v = row[i] ^ flipV;
      if (v < m) m = v;
      g[i] = m;
    }
    m = row[e - 1] ^ flipV;
    hh[e - 1] = m;
    for (let i = e - 2; i >= b; i--) {
      const v = row[i] ^ flipV;
      if (v < m) m = v;
      hh[i] = m;
    }
  }
  for (let i = 0; i + len <= n; i++) {
    const a = hh[i];
    const b = g[i + len - 1];
    out[i] = (a < b ? a : b) ^ flipV;
  }
}

/**
 * The same result as morph(), but faster for large kernels: the structuring element is split into
 * horizontal runs, each run is a running min/max along the rows, and the runs are combined per row.
 */
export function morphFast(img: Img, se: number[], k: number, op: "erode" | "dilate", iterations = 1): Img {
  const r = (k - 1) / 2;
  const runs: { dy: number; dx: number; len: number }[] = [];
  for (let i = 0; i < k; i++) {
    let j = 0;
    while (j < k) {
      if (!se[i * k + j]) {
        j++;
        continue;
      }
      const s = j;
      while (j < k && se[i * k + j]) j++;
      runs.push({ dy: i - r, dx: s - r, len: j - s });
    }
  }
  if (!runs.length) return img;
  const erode = op === "erode";
  const fill = erode ? 255 : 0;
  let cur = img;
  for (let it = 0; it < iterations; it++) {
    const { w, h, c } = cur;
    const out = blank(w, h, c);
    const pw = w + 2 * r;
    const row = new Uint8Array(pw);
    const g = new Uint8Array(pw);
    const hh = new Uint8Array(pw);
    const lens = [...new Set(runs.map((q) => q.len))];
    // ext[len][y][x]: extreme over x' in [x - r, x - r + len - 1] in padded coordinates
    const ext: Uint8Array[] = [];
    for (const len of lens) ext[len] = new Uint8Array(h * pw);
    const acc = new Uint8Array(w);
    for (let ch = 0; ch < c; ch++) {
      for (let y = 0; y < h; y++) {
        row.fill(fill);
        for (let x = 0; x < w; x++) row[x + r] = cur.data[(y * w + x) * c + ch];
        for (const len of lens) runningExtreme(row, pw, len, erode, g, hh, ext[len].subarray(y * pw, (y + 1) * pw));
      }
      for (let y = 0; y < h; y++) {
        acc.fill(fill);
        for (const q of runs) {
          const yy = y + q.dy;
          if (yy < 0 || yy >= h) continue;
          const e = ext[q.len];
          const base = yy * pw + r + q.dx;
          if (erode) for (let x = 0; x < w; x++) acc[x] = e[base + x] < acc[x] ? e[base + x] : acc[x];
          else for (let x = 0; x < w; x++) acc[x] = e[base + x] > acc[x] ? e[base + x] : acc[x];
        }
        for (let x = 0; x < w; x++) out.data[(y * w + x) * c + ch] = acc[x];
      }
    }
    cur = out;
  }
  return cur;
}

export type MorphOp = "erode" | "dilate" | "open" | "close" | "gradient" | "tophat" | "blackhat";

/** cv2.morphologyEx with a structuring element: also the gradient (dilate - erode), top-hat and black-hat. */
export function morphEx(img: Img, shape: Shape, k: number, op: MorphOp, it = 1): Img {
  const se = structuringElement(shape, k);
  const sub = (a: Img, b: Img) => {
    const out = blank(a.w, a.h, a.c);
    for (let i = 0; i < out.data.length; i++) out.data[i] = a.data[i] - b.data[i];
    return out;
  };
  const m = morphFast;
  switch (op) {
    case "erode":
    case "dilate":
      return m(img, se, k, op, it);
    case "open":
      return m(m(img, se, k, "erode", it), se, k, "dilate", it);
    case "close":
      return m(m(img, se, k, "dilate", it), se, k, "erode", it);
    case "gradient":
      return sub(m(img, se, k, "dilate", it), m(img, se, k, "erode", it));
    case "tophat":
      return sub(img, morphEx(img, shape, k, "open", it));
    case "blackhat":
      return sub(morphEx(img, shape, k, "close", it), img);
  }
}

/** cv2.cvtColor(img, cv2.COLOR_BGR2HSV) for our RGB images: H 0..179, S and V 0..255. */
export function toHsv(img: Img): Img {
  const rgb = grayToRgb(img);
  const out = blank(img.w, img.h, 3);
  for (let i = 0; i < out.data.length; i += 3) {
    const [hh, s, v] = rgbToHsv(rgb.data[i], rgb.data[i + 1], rgb.data[i + 2]);
    out.data[i] = hh;
    out.data[i + 1] = s;
    out.data[i + 2] = v;
  }
  return out;
}

/**
 * cv2.inRange(hsv, (lo, sMin, vMin), (hi, 255, 255)). When lo is greater than hi the hue range wraps
 * around 179 to 0 (red), which in Python takes two inRange calls joined with cv2.bitwise_or.
 */
export function hueMask(hsv: Img, lo: number, hi: number, sMin: number, vMin: number): Img {
  const out = blank(hsv.w, hsv.h, 1);
  for (let i = 0, j = 0; i < out.data.length; i++, j += 3) {
    const hh = hsv.data[j];
    out.data[i] = hueIn(hh, lo, hi) && hsv.data[j + 1] >= sMin && hsv.data[j + 2] >= vMin ? 255 : 0;
  }
  return out;
}

/** cv2.bitwise_and(img, img, mask=mask): keeps the pixels where the mask is not 0, the rest is black. */
export function applyMask(img: Img, mask: Img): Img {
  const out = blank(img.w, img.h, img.c);
  for (let i = 0; i < mask.data.length; i++) {
    if (!mask.data[i]) continue;
    for (let ch = 0; ch < img.c; ch++) out.data[i * img.c + ch] = img.data[i * img.c + ch];
  }
  return out;
}

export type HoughLine = { rho: number; theta: number; votes: number };

/**
 * cv2.HoughLines(edges, 1, np.pi / 180, threshold): every edge pixel votes for all the lines
 * x cos(theta) + y sin(theta) = rho through it; local peaks above the threshold win, most votes first.
 */
export function houghLines(edges: Img, thresholdVotes: number, minTheta = 0, maxTheta = Math.PI): HoughLine[] {
  const { w, h } = edges;
  const step = Math.PI / 180;
  const numAngle = cvRound((maxTheta - minTheta) / step);
  const numRho = cvRound((w + h) * 2 + 1);
  const half = Math.floor((numRho - 1) / 2);
  const cos = new Float64Array(numAngle);
  const sin = new Float64Array(numAngle);
  for (let n = 0; n < numAngle; n++) {
    const a = minTheta + n * step;
    cos[n] = Math.cos(a);
    sin[n] = Math.sin(a);
  }
  const stride = numRho + 2;
  const acc = new Int32Array((numAngle + 2) * stride);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!edges.data[y * w + x]) continue;
      for (let n = 0; n < numAngle; n++) acc[(n + 1) * stride + cvRound(x * cos[n] + y * sin[n]) + half + 1]++;
    }
  }
  const found: { base: number; votes: number }[] = [];
  for (let n = 0; n < numAngle; n++) {
    for (let r = 0; r < numRho; r++) {
      const base = (n + 1) * stride + r + 1;
      const v = acc[base];
      if (v > thresholdVotes && v > acc[base - 1] && v >= acc[base + 1] && v > acc[base - stride] && v >= acc[base + stride])
        found.push({ base, votes: v });
    }
  }
  found.sort((a, b) => b.votes - a.votes || a.base - b.base);
  return found.map(({ base, votes }) => {
    const n = Math.floor(base / stride) - 1;
    const r = base - (n + 1) * stride - 1;
    return { rho: r - (numRho - 1) * 0.5, theta: minTheta + n * step, votes };
  });
}

/** Draws a line of thickness t into an RGB image (changes it in place), like cv2.line. */
export function drawLine(img: Img, x0: number, y0: number, x1: number, y1: number, color: [number, number, number], t = 2) {
  const { w, h } = img;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  const r0 = -Math.floor((t - 1) / 2);
  for (let s = 0; s <= n; s++) {
    const cx = Math.round(x0 + ((x1 - x0) * s) / n);
    const cy = Math.round(y0 + ((y1 - y0) * s) / n);
    for (let dy = r0; dy < r0 + t; dy++) {
      for (let dx = r0; dx < r0 + t; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const o = (y * w + x) * 3;
        img.data[o] = color[0];
        img.data[o + 1] = color[1];
        img.data[o + 2] = color[2];
      }
    }
  }
}

/** A mask with 255 inside a convex polygon (pixel centres at integer coordinates), like cv2.fillPoly. */
export function polygonMask(w: number, h: number, pts: { x: number; y: number }[]): Img {
  const out = blank(w, h, 1);
  const n = pts.length;
  for (let y = 0; y < h; y++) {
    const xs: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) xs.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.max(0, Math.ceil(xs[k])); x <= Math.min(w - 1, Math.floor(xs[k + 1])); x++) out.data[y * w + x] = 255;
    }
  }
  return out;
}

/**
 * The 4 corners of the largest white region, ordered top left, top right, bottom right, bottom left:
 * the points with the smallest and largest x + y and y - x (what a document scanner does with the contour).
 */
export function quadCorners(mask: Img): { x: number; y: number }[] | null {
  const { labels, comps } = components(mask);
  if (!comps.length) return null;
  const big = comps.reduce((a, b) => (b.area > a.area ? b : a));
  const { w } = mask;
  let tl = 0;
  let br = 0;
  let tr = 0;
  let bl = 0;
  let sMin = Infinity;
  let sMax = -Infinity;
  let dMin = Infinity;
  let dMax = -Infinity;
  for (let y = big.y0; y <= big.y1; y++) {
    for (let x = big.x0; x <= big.x1; x++) {
      const i = y * w + x;
      if (labels[i] !== big.label) continue;
      const s = x + y;
      const d = y - x;
      if (s < sMin) [sMin, tl] = [s, i];
      if (s > sMax) [sMax, br] = [s, i];
      if (d < dMin) [dMin, tr] = [d, i];
      if (d > dMax) [dMax, bl] = [d, i];
    }
  }
  return [tl, tr, br, bl].map((i) => ({ x: i % w, y: Math.floor(i / w) }));
}

/** Bilinear sample at (x, y) of channel ch; pixels outside the image count as 0 (BORDER_CONSTANT). */
export function sampleBilinear(img: Img, x: number, y: number, ch: number): number {
  const { w, h, c, data } = img;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const px = (xx: number, yy: number) => (xx < 0 || yy < 0 || xx >= w || yy >= h ? 0 : data[(yy * w + xx) * c + ch]);
  return (px(x0, y0) * (1 - fx) + px(x0 + 1, y0) * fx) * (1 - fy) + (px(x0, y0 + 1) * (1 - fx) + px(x0 + 1, y0 + 1) * fx) * fy;
}

/** cv2.warpPerspective(img, M, (W, H)) given the inverse map: each output pixel reads the input at Minv (x, y). */
export function warpPerspectiveInv(img: Img, Minv: number[], W: number, H: number): Img {
  const out = blank(W, H, img.c);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = Minv[6] * x + Minv[7] * y + Minv[8];
      const sx = (Minv[0] * x + Minv[1] * y + Minv[2]) / d;
      const sy = (Minv[3] * x + Minv[4] * y + Minv[5]) / d;
      for (let ch = 0; ch < img.c; ch++) out.data[(y * W + x) * img.c + ch] = sampleBilinear(img, sx, sy, ch);
    }
  }
  return out;
}

/** Applies a 256-entry lookup table to every channel, like cv2.LUT. */
export function applyLut(img: Img, lut: ArrayLike<number>): Img {
  const out = blank(img.w, img.h, img.c);
  for (let i = 0; i < out.data.length; i++) out.data[i] = lut[img.data[i]];
  return out;
}

/** cv2.addWeighted(img, alpha, img, 0, beta): contrast alpha, brightness beta, rounded and clipped. */
export function brightnessContrast(img: Img, alpha: number, beta: number): Img {
  const lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) lut[i] = alpha * i + beta;
  return applyLut(img, lut);
}

/** Gamma curve through a lookup table: 255 (v / 255) ^ gamma. Gamma below 1 brightens the shadows. */
export function gammaLut(gamma: number): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) lut[i] = Math.pow(i / 255, gamma) * 255;
  return lut;
}

/** 256-bin histogram of an 8-bit image (all channels together). */
export function histogram(img: Img): Uint32Array {
  const h = new Uint32Array(256);
  for (let i = 0; i < img.data.length; i++) h[img.data[i]]++;
  return h;
}

/** cv2.equalizeHist(gray): spreads the values so that the cumulative histogram becomes a straight line. */
export function equalizeHist(gray: Img): Img {
  const hist = histogram(gray);
  const total = gray.data.length;
  let i = 0;
  while (i < 255 && !hist[i]) i++;
  const lut = new Uint8ClampedArray(256);
  if (hist[i] === total) {
    lut.fill(i);
    return applyLut(gray, lut);
  }
  const scale = Math.fround(255 / (total - hist[i]));
  let sum = 0;
  lut[i++] = 0;
  for (; i < 256; i++) {
    sum += hist[i];
    lut[i] = Math.fround(sum * scale);
  }
  return applyLut(gray, lut);
}

/**
 * cv2.createCLAHE(clipLimit, (tiles, tiles)).apply(gray): histogram equalization per tile, with each
 * tile histogram clipped at clipLimit times the average bin, then blended between tile centres.
 */
export function clahe(gray: Img, clipLimit: number, tiles: number): Img {
  const { w, h } = gray;
  // like OpenCV, pad the image (mirror) so that it splits into equal tiles
  const pw = w % tiles ? w + tiles - (w % tiles) : w;
  const ph = h % tiles ? h + tiles - (h % tiles) : h;
  const tw = pw / tiles;
  const th = ph / tiles;
  const tx = borderTable(w, 0, "reflect101");
  const area = tw * th;
  const clip = clipLimit > 0 ? Math.max(Math.floor((clipLimit * area) / 256), 1) : 0;
  const luts = new Uint8ClampedArray(tiles * tiles * 256);
  const hist = new Int32Array(256);
  const lutScale = Math.fround(255 / area);
  for (let ty = 0; ty < tiles; ty++) {
    for (let txi = 0; txi < tiles; txi++) {
      hist.fill(0);
      for (let y = ty * th; y < (ty + 1) * th; y++) {
        const sy = reflect101(y, h);
        for (let x = txi * tw; x < (txi + 1) * tw; x++) {
          const sx = x < w ? tx[x] : reflect101(x, w);
          hist[gray.data[sy * w + sx]]++;
        }
      }
      if (clip > 0) {
        let excess = 0;
        for (let i = 0; i < 256; i++) {
          if (hist[i] > clip) {
            excess += hist[i] - clip;
            hist[i] = clip;
          }
        }
        const batch = Math.floor(excess / 256);
        let residual = excess - batch * 256;
        for (let i = 0; i < 256; i++) hist[i] += batch;
        if (residual > 0) {
          const stepR = Math.max(Math.floor(256 / residual), 1);
          for (let i = 0; i < 256 && residual > 0; i += stepR, residual--) hist[i]++;
        }
      }
      const base = (ty * tiles + txi) * 256;
      let sum = 0;
      for (let i = 0; i < 256; i++) {
        sum += hist[i];
        luts[base + i] = Math.fround(sum * lutScale);
      }
    }
  }
  const out = blank(w, h, 1);
  for (let y = 0; y < h; y++) {
    const tyf = y / th - 0.5;
    let ty1 = Math.floor(tyf);
    let ty2 = ty1 + 1;
    const ya = tyf - ty1;
    ty1 = Math.max(ty1, 0);
    ty2 = Math.min(ty2, tiles - 1);
    for (let x = 0; x < w; x++) {
      const txf = x / tw - 0.5;
      let tx1 = Math.floor(txf);
      let tx2 = tx1 + 1;
      const xa = txf - tx1;
      tx1 = Math.max(tx1, 0);
      tx2 = Math.min(tx2, tiles - 1);
      const v = gray.data[y * w + x];
      const l11 = luts[(ty1 * tiles + tx1) * 256 + v];
      const l12 = luts[(ty1 * tiles + tx2) * 256 + v];
      const l21 = luts[(ty2 * tiles + tx1) * 256 + v];
      const l22 = luts[(ty2 * tiles + tx2) * 256 + v];
      out.data[y * w + x] = (l11 * (1 - xa) + l12 * xa) * (1 - ya) + (l21 * (1 - xa) + l22 * xa) * ya;
    }
  }
  return out;
}

export type Interp = "nearest" | "linear" | "area";

/** Source positions and weights along one axis for cv2.resize. */
function resizeTaps(n: number, m: number, interp: Interp, scale: number): { idx: number[][]; wt: number[][] } {
  const idx: number[][] = [];
  const wt: number[][] = [];
  for (let d = 0; d < m; d++) {
    if (interp === "nearest") {
      idx.push([Math.min(Math.floor(d * scale), n - 1)]);
      wt.push([1]);
    } else if (interp === "area" && scale >= 1) {
      // the exact overlap of the output cell [d s, (d + 1) s) with each input pixel
      const a = d * scale;
      const b = Math.min(a + scale, n);
      const ii: number[] = [];
      const ww: number[] = [];
      for (let s = Math.floor(a); s < b; s++) {
        const ov = Math.min(b, s + 1) - Math.max(a, s);
        if (ov > 1e-9) {
          ii.push(s);
          ww.push(ov / (b - a));
        }
      }
      idx.push(ii);
      wt.push(ww);
    } else {
      let f = (d + 0.5) * scale - 0.5;
      let s = Math.floor(f);
      f -= s;
      if (s < 0) {
        s = 0;
        f = 0;
      }
      if (s >= n - 1) {
        s = n - 1;
        f = 0;
      }
      idx.push(f ? [s, s + 1] : [s]);
      wt.push(f ? [1 - f, f] : [1]);
    }
  }
  return { idx, wt };
}

/**
 * cv2.resize(img, None, fx=f, fy=f, interpolation=...): nearest picks one pixel, linear blends 4,
 * area averages every input pixel under the output pixel (for shrinking; it blends like linear when enlarging).
 */
export function resize(img: Img, f: number, interp: Interp): Img {
  const W = Math.max(1, Math.round(img.w * f));
  const H = Math.max(1, Math.round(img.h * f));
  const { w, c } = img;
  const tx = resizeTaps(img.w, W, interp, 1 / f);
  const ty = resizeTaps(img.h, H, interp, 1 / f);
  const tmp = new Float32Array(W * img.h * c);
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < W; x++) {
      const ii = tx.idx[x];
      const ww = tx.wt[x];
      for (let ch = 0; ch < c; ch++) {
        let s = 0;
        for (let q = 0; q < ii.length; q++) s += ww[q] * img.data[(y * w + ii[q]) * c + ch];
        tmp[(y * W + x) * c + ch] = s;
      }
    }
  }
  const out = new Float32Array(W * H * c);
  for (let y = 0; y < H; y++) {
    const ii = ty.idx[y];
    const ww = ty.wt[y];
    for (let x = 0; x < W * c; x++) {
      let s = 0;
      for (let q = 0; q < ii.length; q++) s += ww[q] * tmp[ii[q] * W * c + x];
      out[y * W * c + x] = s;
    }
  }
  return saturateImg(out, W, H, c);
}

/** cv2.getRotationMatrix2D(center, angle, scale): positive angles turn the image counterclockwise. */
export function rotationMatrix(cx: number, cy: number, angleDeg: number, scale: number): number[] {
  const a = (angleDeg * Math.PI) / 180;
  const al = scale * Math.cos(a);
  const be = scale * Math.sin(a);
  return [al, be, (1 - al) * cx - be * cy, -be, al, be * cx + (1 - al) * cy];
}

/** cv2.warpAffine(img, M, (W, H)): bilinear, pixels from outside the image are black. */
export function warpAffine(img: Img, M: number[], W: number, H: number): Img {
  const det = M[0] * M[4] - M[1] * M[3];
  const i0 = M[4] / det;
  const i1 = -M[1] / det;
  const i3 = -M[3] / det;
  const i4 = M[0] / det;
  const i2 = -(i0 * M[2] + i1 * M[5]);
  const i5 = -(i3 * M[2] + i4 * M[5]);
  const out = blank(W, H, img.c);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const sx = i0 * x + i1 * y + i2;
      const sy = i3 * x + i4 * y + i5;
      for (let ch = 0; ch < img.c; ch++) out.data[(y * W + x) * img.c + ch] = sampleBilinear(img, sx, sy, ch);
    }
  }
  return out;
}

/** cv2.flip(img, code): 1 mirrors left-right, 0 upside down, -1 both. */
export function flip(img: Img, code: -1 | 0 | 1): Img {
  const { w, h, c } = img;
  const out = blank(w, h, c);
  for (let y = 0; y < h; y++) {
    const sy = code === 1 ? y : h - 1 - y;
    for (let x = 0; x < w; x++) {
      const sx = code === 0 ? x : w - 1 - x;
      for (let ch = 0; ch < c; ch++) out.data[(y * w + x) * c + ch] = img.data[(sy * w + sx) * c + ch];
    }
  }
  return out;
}

/** img[y0:y0 + h, x0:x0 + w]: a rectangle cut out of the image. */
export function crop(img: Img, x0: number, y0: number, cw: number, ch: number): Img {
  const c = img.c;
  const out = blank(cw, ch, c);
  for (let y = 0; y < ch; y++) {
    const s = ((y0 + y) * img.w + x0) * c;
    out.data.set(img.data.subarray(s, s + cw * c), y * cw * c);
  }
  return out;
}

/** Adds Gaussian noise with standard deviation sigma to every value (seeded, so it is the same every time). */
export function addGaussianNoise(img: Img, sigma: number, rand: () => number): Img {
  const out = blank(img.w, img.h, img.c);
  for (let i = 0; i < out.data.length; i += 2) {
    // Box-Muller gives two independent values per pair of random numbers
    const u = Math.max(rand(), 1e-12);
    const v = rand();
    const r = sigma * Math.sqrt(-2 * Math.log(u));
    out.data[i] = img.data[i] + r * Math.cos(2 * Math.PI * v);
    if (i + 1 < out.data.length) out.data[i + 1] = img.data[i + 1] + r * Math.sin(2 * Math.PI * v);
  }
  return out;
}

/** Sets a share `amount` of the pixels to black or white (half each), all channels together. */
export function addSaltPepper(img: Img, amount: number, rand: () => number): Img {
  const out: Img = { ...img, data: new Uint8ClampedArray(img.data) };
  const n = img.w * img.h;
  for (let i = 0; i < n; i++) {
    const r = rand();
    if (r >= amount) continue;
    const v = r < amount / 2 ? 0 : 255;
    for (let ch = 0; ch < img.c; ch++) out.data[i * img.c + ch] = v;
  }
  return out;
}

// 3 x 5 pixel digits, one string per row, for labels drawn into images.
const DIGITS = [
  "111101101101111",
  "010110010010111",
  "111001111100111",
  "111001111001111",
  "101101111001001",
  "111100111001111",
  "111100111101111",
  "111001010010010",
  "111101111101111",
  "111101111001111",
];

/** Writes a number into an RGB image with a small pixel font (changes it in place). */
export function drawNumber(img: Img, x: number, y: number, value: number, color: [number, number, number], scale = 2) {
  const s = String(value);
  for (let k = 0; k < s.length; k++) {
    const g = DIGITS[s.charCodeAt(k) - 48];
    if (!g) continue;
    for (let i = 0; i < 15; i++) {
      if (g[i] !== "1") continue;
      const gx = x + k * 4 * scale + (i % 3) * scale;
      const gy = y + Math.floor(i / 3) * scale;
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const px = gx + dx;
          const py = gy + dy;
          if (px < 0 || py < 0 || px >= img.w || py >= img.h) continue;
          const o = (py * img.w + px) * 3;
          img.data[o] = color[0];
          img.data[o + 1] = color[1];
          img.data[o + 2] = color[2];
        }
      }
    }
  }
}

/** Paints an image onto a canvas of the same size (browser only: call it from an effect). */
export function paintImg(cv: HTMLCanvasElement, img: Img) {
  if (cv.width !== img.w) cv.width = img.w;
  if (cv.height !== img.h) cv.height = img.h;
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  const id = ctx.createImageData(img.w, img.h);
  const px = id.data;
  for (let i = 0; i < img.w * img.h; i++) {
    const o = i * 4;
    if (img.c === 1) {
      const v = img.data[i];
      px[o] = v;
      px[o + 1] = v;
      px[o + 2] = v;
    } else {
      px[o] = img.data[3 * i];
      px[o + 1] = img.data[3 * i + 1];
      px[o + 2] = img.data[3 * i + 2];
    }
    px[o + 3] = 255;
  }
  ctx.putImageData(id, 0, 0);
}
