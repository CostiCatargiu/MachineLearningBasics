// Grayscale image helpers shared by FilterPlayground and HogDemo.
// Images are row-major Float32Arrays with values 0..1 (0 is black).

import { gaussian, seeded } from "../ui";

export type Gray = { w: number; h: number; data: Float32Array };

export type Kernel = { size: number; data: number[] };

export type Border = "edge" | "zero";

export const SOBEL_X: Kernel = { size: 3, data: [-1, 0, 1, -2, 0, 2, -1, 0, 1] };
export const SOBEL_Y: Kernel = { size: 3, data: [-1, -2, -1, 0, 0, 0, 1, 2, 1] };
export const LAPLACIAN: Kernel = { size: 3, data: [0, 1, 0, 1, -4, 1, 0, 1, 0] };

/** Normalized 2D Gaussian, size 2 * ceil(3 sigma) + 1, so the bell is almost complete. */
export function gaussianKernel(sigma: number): Kernel {
  const r = Math.max(1, Math.ceil(3 * sigma));
  const size = 2 * r + 1;
  const data: number[] = [];
  let sum = 0;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const v = Math.exp(-(x * x + y * y) / (2 * sigma * sigma));
      data.push(v);
      sum += v;
    }
  }
  return { size, data: data.map((v) => v / sum) };
}

/**
 * Same-size convolution as in lesson 11 (the kernel is not flipped), centred on each pixel.
 * border "edge" repeats the nearest border pixel; "zero" treats pixels outside the image as 0.
 */
export function convolve(img: Gray, k: Kernel, border: Border): Float32Array {
  const { w, h, data } = img;
  const out = new Float32Array(w * h);
  const r = (k.size - 1) / 2;
  const kd = k.data;
  for (let y = 0; y < h; y++) {
    const inside = y >= r && y < h - r;
    for (let x = 0; x < w; x++) {
      let s = 0;
      if (inside && x >= r && x < w - r) {
        for (let a = 0; a < k.size; a++) {
          const row = (y + a - r) * w + x - r;
          const kr = a * k.size;
          for (let b = 0; b < k.size; b++) s += data[row + b] * kd[kr + b];
        }
      } else {
        for (let a = 0; a < k.size; a++) {
          let yy = y + a - r;
          if (yy < 0 || yy >= h) {
            if (border === "zero") continue;
            yy = yy < 0 ? 0 : h - 1;
          }
          for (let b = 0; b < k.size; b++) {
            let xx = x + b - r;
            if (xx < 0 || xx >= w) {
              if (border === "zero") continue;
              xx = xx < 0 ? 0 : w - 1;
            }
            s += data[yy * w + xx] * kd[a * k.size + b];
          }
        }
      }
      out[y * w + x] = s;
    }
  }
  return out;
}

/** Pixel value with the same border rule as convolve. */
export function pixelAt(img: Gray, x: number, y: number, border: Border): number {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h) {
    if (border === "zero") return 0;
    x = Math.min(img.w - 1, Math.max(0, x));
    y = Math.min(img.h - 1, Math.max(0, y));
  }
  return img.data[y * img.w + x];
}

export function addNoise(img: Gray, sigma: number, seed = 7): Gray {
  if (sigma <= 0) return img;
  const rand = seeded(seed);
  const data = new Float32Array(img.data.length);
  for (let i = 0; i < data.length; i++) data[i] = Math.min(1, Math.max(0, img.data[i] + sigma * gaussian(rand)));
  return { w: img.w, h: img.h, data };
}

export function scale(img: Gray, factor: number): Gray {
  if (factor === 1) return img;
  const data = new Float32Array(img.data.length);
  for (let i = 0; i < data.length; i++) data[i] = img.data[i] * factor;
  return { w: img.w, h: img.h, data };
}

// ---------- drawing synthetic scenes without a canvas (pure, so it also works on the server) ----------

/** Distance from point (px, py) to the segment from (ax, ay) to (bx, by). */
function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
  const ex = px - ax - t * dx;
  const ey = py - ay - t * dy;
  return Math.sqrt(ex * ex + ey * ey);
}

type Seg = [number, number, number, number];

/** Block letters "ML" as line segments, inside a box starting at (x0, y0) with height hgt. */
function lettersML(x0: number, y0: number, hgt: number): Seg[] {
  const w = hgt * 0.8;
  const m: Seg[] = [
    [x0, y0 + hgt, x0, y0],
    [x0, y0, x0 + w / 2, y0 + hgt * 0.55],
    [x0 + w / 2, y0 + hgt * 0.55, x0 + w, y0],
    [x0 + w, y0, x0 + w, y0 + hgt],
  ];
  const lx = x0 + w + hgt * 0.3;
  const l: Seg[] = [
    [lx, y0, lx, y0 + hgt],
    [lx, y0 + hgt, lx + w * 0.7, y0 + hgt],
  ];
  return [...m, ...l];
}

/** The built-in scene of the filter playground: 256 x 192 pixels. */
export function makeScene(): Gray {
  const w = 256;
  const h = 192;
  const data = new Float32Array(w * h);
  const text = lettersML(18, 118, 54);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const cx = x + 0.5;
      const cy = y + 0.5;
      // background: brightness grows smoothly from left to right
      let v = 0.18 + 0.3 * (x / (w - 1));
      // bright disc
      if ((cx - 58) ** 2 + (cy - 54) ** 2 < 36 ** 2) v = 0.9;
      // dark rectangle
      if (x >= 118 && x < 176 && y >= 20 && y < 84) v = 0.05;
      // light triangle
      const ty = (cy - 22) / 64;
      if (ty >= 0 && ty <= 1 && Math.abs(cx - 218) <= ty * 30) v = 0.75;
      // fine vertical stripes, 2 pixels light and 2 pixels dark
      if (x >= 140 && x < 196 && y >= 112 && y < 176) v = x % 4 < 2 ? 0.85 : 0.15;
      // a soft square: brightness falls off gradually towards its border
      if (x >= 208 && x < 248 && y >= 120 && y < 176) {
        const d = Math.min(x - 208, 247 - x, y - 120, 175 - y);
        v = 0.3 + 0.6 * Math.min(1, d / 14);
      }
      // text "ML"
      for (const s of text) {
        if (segDist(cx, cy, s[0], s[1], s[2], s[3]) < 4.5) {
          v = 0.95;
          break;
        }
      }
      data[y * w + x] = v;
    }
  }
  return { w, h, data };
}

/** A simple standing person on a plain background: 128 x 192 pixels, for the HOG demo. */
export function makePersonScene(): Gray {
  const w = 128;
  const h = 192;
  const data = new Float32Array(w * h);
  const limbs: { s: Seg; r: number }[] = [
    { s: [64, 58, 64, 112], r: 15 }, // body
    { s: [60, 62, 34, 106], r: 5.5 }, // left arm
    { s: [68, 62, 94, 106], r: 5.5 }, // right arm
    { s: [58, 112, 46, 176], r: 7 }, // left leg
    { s: [70, 112, 82, 176], r: 7 }, // right leg
  ];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const cx = x + 0.5;
      const cy = y + 0.5;
      // background: a little lighter towards the bottom, plus a darker ground strip
      let v = 0.22 + 0.1 * (y / (h - 1));
      if (y >= 178) v = 0.12;
      // head
      if ((cx - 64) ** 2 + (cy - 34) ** 2 < 15 ** 2) v = 0.85;
      for (const { s, r } of limbs) {
        if (segDist(cx, cy, s[0], s[1], s[2], s[3]) < r) {
          v = 0.85;
          break;
        }
      }
      data[y * w + x] = v;
    }
  }
  return { w, h, data };
}

// ---------- browser-only helpers (call them from effects and event handlers) ----------

/** Reads an image file, scales it down so its longer side is at most maxSize, and converts it to gray. */
export async function loadGrayImage(file: File, maxSize: number): Promise<Gray> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, maxSize / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * s));
  const h = Math.max(1, Math.round(bmp.height * s));
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const px = ctx.getImageData(0, 0, w, h).data;
  const data = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) data[i] = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255;
  return { w, h, data };
}

export type ViewMode = "gray" | "signed" | "abs" | "direction";

/**
 * Paints values onto a canvas of the same size.
 * gray: clamp to 0..1. signed: cyan for positive, pink for negative, black for 0.
 * abs: |v| as brightness. direction: brightness from |v| (mag) and colour from the angle (unsigned).
 */
export function paint(
  cv: HTMLCanvasElement,
  w: number,
  h: number,
  values: Float32Array,
  mode: ViewMode,
  angle?: Float32Array,
) {
  if (cv.width !== w) cv.width = w;
  if (cv.height !== h) cv.height = h;
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  const img = ctx.createImageData(w, h);
  const px = img.data;
  let m = 0;
  if (mode !== "gray") for (let i = 0; i < values.length; i++) m = Math.max(m, Math.abs(values[i]));
  const inv = m > 0 ? 1 / m : 0;
  for (let i = 0; i < w * h; i++) {
    const v = values[i];
    const o = i * 4;
    let r: number, g: number, b: number;
    if (mode === "gray") {
      r = g = b = 255 * Math.min(1, Math.max(0, v));
    } else if (mode === "abs") {
      r = g = b = 255 * Math.abs(v) * inv;
    } else if (mode === "signed") {
      const t = Math.min(1, Math.abs(v) * inv);
      if (v >= 0) [r, g, b] = [34 * t, 211 * t, 238 * t];
      else [r, g, b] = [244 * t, 114 * t, 182 * t];
    } else {
      const t = Math.min(1, Math.abs(v) * inv * 1.5);
      [r, g, b] = hueToRgb(angle ? angle[i] / 180 : 0).map((c) => c * t) as [number, number, number];
    }
    px[o] = r;
    px[o + 1] = g;
    px[o + 2] = b;
    px[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

/** Fully saturated colour for a hue in 0..1, as 0..255 RGB. */
export function hueToRgb(hue: number): [number, number, number] {
  const h6 = ((hue % 1) + 1) % 1 * 6;
  const c = 255;
  const x = c * (1 - Math.abs((h6 % 2) - 1));
  if (h6 < 1) return [c, x, 0];
  if (h6 < 2) return [x, c, 0];
  if (h6 < 3) return [0, c, x];
  if (h6 < 4) return [0, x, c];
  if (h6 < 5) return [x, 0, c];
  return [c, 0, x];
}
