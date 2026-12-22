// Turns a drawing into a 28 x 28 input the way MNIST was made: crop to the digit, scale the larger
// side to 20 px (keeping the aspect ratio), then place it in a 28 x 28 image centered by its center of mass.

/**
 * @param rgba canvas pixels (RGBA), white strokes on black; the red channel is used as intensity
 * @returns 784 values in 0..1, or null when nothing is drawn
 */
export function preprocess(rgba: Uint8ClampedArray, width: number, height: number): Float32Array | null {
  const src = new Float32Array(width * height);
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const v = rgba[(y * width + x) * 4] / 255;
      src[y * width + x] = v;
      if (v > 0.05) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;

  // Bounding box (in pixels) and the size of the scaled digit.
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const scale = 20 / Math.max(bw, bh);
  const tw = Math.max(1, Math.round(bw * scale));
  const th = Math.max(1, Math.round(bh * scale));

  // Area-average resampling: every small pixel is the mean of the large pixels it covers.
  const small = new Float32Array(tw * th);
  const sx = bw / tw;
  const sy = bh / th;
  for (let ty = 0; ty < th; ty++) {
    const ay = y0 + ty * sy, by = ay + sy;
    for (let tx = 0; tx < tw; tx++) {
      const ax = x0 + tx * sx, bx = ax + sx;
      let sum = 0;
      for (let y = Math.floor(ay); y < Math.ceil(by); y++) {
        const wy = Math.min(by, y + 1) - Math.max(ay, y);
        if (wy <= 0) continue;
        for (let x = Math.floor(ax); x < Math.ceil(bx); x++) {
          const wx = Math.min(bx, x + 1) - Math.max(ax, x);
          if (wx > 0) sum += wy * wx * src[y * width + x];
        }
      }
      small[ty * tw + tx] = Math.min(1, sum / (sx * sy));
    }
  }

  // Center of mass of the scaled digit.
  let mass = 0, cx = 0, cy = 0;
  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      const v = small[y * tw + x];
      mass += v;
      cx += v * (x + 0.5);
      cy += v * (y + 0.5);
    }
  }
  if (mass === 0) return null;
  cx /= mass;
  cy /= mass;

  // Integer offset that moves the center of mass to the middle (14, 14), kept inside the image.
  const ox = Math.min(28 - tw, Math.max(0, Math.round(14 - cx)));
  const oy = Math.min(28 - th, Math.max(0, Math.round(14 - cy)));
  const out = new Float32Array(784);
  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) out[(y + oy) * 28 + x + ox] = small[y * tw + x];
  }
  return out;
}

/** Decodes a base64 string of 784 bytes (0..255) into 0..1 values. */
export function decodeSample(b64: string): Float32Array {
  const bin = atob(b64);
  const out = new Float32Array(784);
  for (let i = 0; i < 784 && i < bin.length; i++) out[i] = bin.charCodeAt(i) / 255;
  return out;
}
