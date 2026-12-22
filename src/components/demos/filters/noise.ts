// Extra helpers for FilterPlayground: salt-and-pepper noise and the median filter.
import { seeded } from "../ui";
import { pixelAt } from "../vision/image";
import type { Border, Gray } from "../vision/image";

/** Sets a share `amount` of the pixels to pure black or pure white (half each), the rest unchanged. */
export function addSaltPepper(img: Gray, amount: number, seed = 11): Gray {
  if (amount <= 0) return img;
  const rand = seeded(seed);
  const data = Float32Array.from(img.data);
  for (let i = 0; i < data.length; i++) {
    const r = rand();
    if (r < amount / 2) data[i] = 0;
    else if (r < amount) data[i] = 1;
  }
  return { w: img.w, h: img.h, data };
}

/** The values of the size x size window around (x, y), row by row, with the given border rule. */
export function windowAt(img: Gray, x: number, y: number, size: number, border: Border): number[] {
  const r = (size - 1) / 2;
  const out: number[] = [];
  for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) out.push(pixelAt(img, x + b, y + a, border));
  return out;
}

/** Median of each 3 x 3 window: sorts the 9 values and keeps the 5th. Not a convolution. */
export function median3(img: Gray, border: Border): Float32Array {
  const { w, h } = img;
  const out = new Float32Array(w * h);
  const buf = new Float32Array(9);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let n = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) buf[n++] = pixelAt(img, x + b, y + a, border);
      buf.sort();
      out[y * w + x] = buf[4];
    }
  }
  return out;
}
