// Helpers for ShrinkingObjectDemo: a car seen from the front, drawn on a pixel grid, then average-pooled by a stride.

export type RGB = [number, number, number];

/** Deterministic pixel noise in [0, 1): a hash of the pixel position, so the asphalt looks the same on every render. */
function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

/** Colour of the car at a point (u, v) of its unit box, or null for background. */
function carAt(u: number, v: number): RGB | null {
  if (u < 0 || u > 1 || v < 0 || v > 1) return null;
  // wheels
  if (v > 0.8 && ((u > 0.08 && u < 0.28) || (u > 0.72 && u < 0.92))) return [24, 24, 28];
  // body
  if (v > 0.44 && v < 0.84 && u > 0.03 && u < 0.97) {
    const lx = u < 0.5 ? 0.2 : 0.8;
    if ((u - lx) ** 2 + (v - 0.58) ** 2 < 0.0049) return [255, 226, 120]; // headlights
    if (v > 0.68 && v < 0.74 && u > 0.36 && u < 0.64) return [40, 40, 48]; // grille
    return [214, 64, 64];
  }
  // cabin: a trapezoid narrower at the top
  if (v >= 0.06 && v <= 0.44) {
    const half = 0.28 + (v - 0.06) * 0.45;
    if (Math.abs(u - 0.5) < half) {
      const glassHalf = half - 0.06;
      if (v > 0.12 && v < 0.4 && Math.abs(u - 0.5) < glassHalf) return [70, 110, 150];
      return [214, 64, 64];
    }
  }
  return null;
}

function asphalt(x: number, y: number): RGB {
  const n = hash(x, y) * 26 - 13;
  const g = 92 + n;
  return [g, g + 2, g + 6];
}

export type Patch = { size: number; data: Float32Array };

/**
 * Renders a square window of `win` input pixels with the car's box at (x0, y0), side `side`.
 * Each pixel averages 2 × 2 samples, so small cars are antialiased like a real camera image.
 */
export function renderPatch(win: number, x0: number, y0: number, side: number): Patch {
  const data = new Float32Array(win * win * 3);
  const sub = [0.25, 0.75];
  for (let y = 0; y < win; y++) {
    for (let x = 0; x < win; x++) {
      const bg = asphalt(x, y);
      let r = 0, g = 0, b = 0;
      for (const sy of sub) {
        for (const sx of sub) {
          const c = carAt((x + sx - x0) / side, (y + sy - y0) / side) ?? bg;
          r += c[0]; g += c[1]; b += c[2];
        }
      }
      const i = (y * win + x) * 3;
      data[i] = r / 4; data[i + 1] = g / 4; data[i + 2] = b / 4;
    }
  }
  return { size: win, data };
}

/** Average pooling with a square window equal to the stride, as a rough picture of what one feature-map cell summarises. */
export function pool(p: Patch, stride: number): Patch {
  const n = Math.floor(p.size / stride);
  const data = new Float32Array(n * n * 3);
  const k = stride * stride;
  for (let cy = 0; cy < n; cy++) {
    for (let cx = 0; cx < n; cx++) {
      let r = 0, g = 0, b = 0;
      for (let y = cy * stride; y < (cy + 1) * stride; y++) {
        for (let x = cx * stride; x < (cx + 1) * stride; x++) {
          const i = (y * p.size + x) * 3;
          r += p.data[i]; g += p.data[i + 1]; b += p.data[i + 2];
        }
      }
      const o = (cy * n + cx) * 3;
      data[o] = r / k; data[o + 1] = g / k; data[o + 2] = b / k;
    }
  }
  return { size: n, data };
}

/** Number of cell centres (i + 0.5) · stride strictly inside [a, b) along one axis, counted over the window. */
export function centresInside(a: number, b: number, stride: number, win: number) {
  let n = 0;
  for (let i = 0; i < win / stride; i++) {
    const c = (i + 0.5) * stride;
    if (c > a && c < b) n++;
  }
  return n;
}

/** IoU of a square of side s with a copy shifted sideways by d pixels. */
export function shiftedIou(s: number, d: number) {
  if (d >= s) return 0;
  return (s - d) / (s + d);
}
