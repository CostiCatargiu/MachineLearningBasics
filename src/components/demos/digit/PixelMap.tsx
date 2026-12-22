"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "@/lib/useTheme";

type Mode = "gray" | "heat" | "diverging";

/**
 * Draws a w x h slice of `data` (starting at `offset`) as a small pixelated image.
 * gray: values 0..1 as black to white. heat: normalized to the slice maximum, black to cyan to white.
 * diverging: positive cyan, negative pink, transparent near zero (shows the panel behind it).
 */
export function PixelMap({
  data,
  offset = 0,
  w,
  h,
  mode,
  size,
  title,
  className = "",
}: {
  data: Float32Array | null;
  offset?: number;
  w: number;
  h: number;
  mode: Mode;
  /** Largest CSS width in px; the image shrinks to fit narrower containers. */
  size: number;
  title?: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const light = useTheme() === "light";

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(w, h);
    const px = img.data;
    const n = w * h;
    let scale = 1;
    if (data && mode !== "gray") {
      let m = 0;
      for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(data[offset + i]));
      scale = m > 0 ? 1 / m : 0;
    }
    for (let i = 0; i < n; i++) {
      const v = data ? data[offset + i] * scale : 0;
      const o = i * 4;
      if (mode === "diverging") {
        const t = Math.min(1, Math.abs(v));
        // On a white panel the dark-theme cyan and pink are too pale, so light mode uses the 600 shades.
        px[o] = v >= 0 ? (light ? 8 : 34) : light ? 219 : 244;
        px[o + 1] = v >= 0 ? (light ? 145 : 211) : light ? 39 : 114;
        px[o + 2] = v >= 0 ? (light ? 178 : 238) : light ? 119 : 182;
        px[o + 3] = Math.round(255 * t);
      } else if (mode === "heat") {
        const t = Math.min(1, Math.max(0, v));
        if (t < 0.5) {
          const a = t * 2;
          px[o] = 34 * a;
          px[o + 1] = 211 * a;
          px[o + 2] = 238 * a;
        } else {
          const a = t * 2 - 1;
          px[o] = 34 + (255 - 34) * a;
          px[o + 1] = 211 + (255 - 211) * a;
          px[o + 2] = 238 + (255 - 238) * a;
        }
        px[o + 3] = 255;
      } else {
        const g = Math.round(255 * Math.min(1, Math.max(0, v)));
        px[o] = g;
        px[o + 1] = g;
        px[o + 2] = g;
        px[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [data, offset, w, h, mode, light]);

  return (
    <canvas
      ref={ref}
      width={w}
      height={h}
      title={title}
      aria-label={title}
      className={`block rounded-sm ${className}`}
      style={{ width: "100%", maxWidth: size, height: "auto", aspectRatio: `${w} / ${h}`, imageRendering: "pixelated" }}
    />
  );
}
