// Color conversions with OpenCV's 8-bit conventions: H in 0..179 (degrees / 2), S and V in 0..255.

/** cv2.cvtColor(..., COLOR_RGB2HSV) for one 8-bit pixel. */
export function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const v = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const diff = v - mn;
  const s = v === 0 ? 0 : (255 * diff) / v;
  let h = 0;
  if (diff > 0) {
    if (v === r) h = (60 * (g - b)) / diff;
    else if (v === g) h = 120 + (60 * (b - r)) / diff;
    else h = 240 + (60 * (r - g)) / diff;
  }
  if (h < 0) h += 360;
  return [Math.round(h / 2) % 180, Math.round(s), v];
}

/** The inverse, for drawing: H 0..179, S and V 0..255, back to 8-bit RGB. */
export function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const hh = ((h * 2) % 360) / 60;
  const ss = s / 255;
  const c = v * ss;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const m = v - c;
  let rgb: [number, number, number];
  if (hh < 1) rgb = [c, x, 0];
  else if (hh < 2) rgb = [x, c, 0];
  else if (hh < 3) rgb = [0, c, x];
  else if (hh < 4) rgb = [0, x, c];
  else if (hh < 5) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return [Math.round(rgb[0] + m), Math.round(rgb[1] + m), Math.round(rgb[2] + m)];
}

/** Is hue h inside the range [lo, hi]? When lo is greater than hi, the range wraps around 179 to 0 (red). */
export function hueIn(h: number, lo: number, hi: number) {
  return lo <= hi ? h >= lo && h <= hi : h >= lo || h <= hi;
}
