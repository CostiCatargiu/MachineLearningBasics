"use client";

import { useEffect, useRef } from "react";
import type { PointerEvent } from "react";
import { KINDS, KIND_COLORS } from "./shapes";
import type { Det } from "./shapes";
import { heat } from "./XrayKit";

/** A small picture (1 or 3 channels, 0 to 1) drawn large, with boxes on top and, if asked, the score of each cell. */
export function ShapeView({
  img,
  side,
  dets,
  cells,
  grid = 0,
  size = 288,
  labels = true,
  title,
  onPointerDown,
  onPointerMove,
  onPointerUp,
}: {
  img: Float32Array;
  side: number;
  dets: Det[];
  /** One value from 0 to 1 per cell: how sure the cell is that an object is here. */
  cells?: number[];
  grid?: number;
  size?: number;
  labels?: boolean;
  title: string;
  onPointerDown?: (e: PointerEvent<HTMLCanvasElement>) => void;
  onPointerMove?: (e: PointerEvent<HTMLCanvasElement>) => void;
  onPointerUp?: (e: PointerEvent<HTMLCanvasElement>) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const n = side * side;
    const channels = img.length / n;
    const px = new ImageData(side, side);
    for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) px.data[4 * i + c] = c === 3 ? 255 : 255 * img[(channels === 3 ? c * n : 0) + i];
    const small = document.createElement("canvas");
    small.width = small.height = side;
    small.getContext("2d")?.putImageData(px, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, size, size);
    const k = size / side;
    if (cells && grid) {
      const c = size / grid;
      cells.forEach((v, i) => {
        if (v < 0.03) return;
        ctx.fillStyle = `rgba(250, 204, 21, ${0.6 * v})`;
        ctx.fillRect((i % grid) * c, Math.floor(i / grid) * c, c, c);
      });
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 1;
      for (let i = 1; i < grid; i++) {
        ctx.strokeRect(i * c, -2, 0, size + 4);
        ctx.strokeRect(-2, i * c, size + 4, 0);
      }
    }
    for (const d of dets) {
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(0,0,0,0.7)";
      ctx.strokeRect(d.x1 * k, d.y1 * k, (d.x2 - d.x1) * k, (d.y2 - d.y1) * k);
      ctx.lineWidth = 3;
      ctx.strokeStyle = KIND_COLORS[d.kind];
      ctx.strokeRect(d.x1 * k, d.y1 * k, (d.x2 - d.x1) * k, (d.y2 - d.y1) * k);
    }
    if (labels)
      for (const d of dets) {
        const text = `${KINDS[d.kind]} ${d.score.toFixed(2)}`;
        const f = Math.max(13, size / 22);
        ctx.font = `600 ${f}px system-ui, sans-serif`;
        ctx.textBaseline = "top";
        const w = ctx.measureText(text).width + f * 0.6;
        const x = Math.min(Math.max(0, d.x1 * k), size - w);
        const y = Math.max(0, d.y1 * k - f * 1.4);
        ctx.fillStyle = KIND_COLORS[d.kind];
        ctx.fillRect(x, y, w, f * 1.4);
        ctx.fillStyle = "#0b1020";
        ctx.fillText(text, x + f * 0.3, y + f * 0.2);
      }
  });
  return <canvas ref={ref} width={size} height={size} role="img" aria-label={title} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} className={`block aspect-square w-full rounded-lg border border-border ${onPointerDown ? "cursor-grab touch-none active:cursor-grabbing" : ""}`} />;
}

/** A filter of the first layer as a small picture: grey where a weight is 0. */
export function FilterView({ w, at, k, channels, title }: { w: Float32Array; at: number; k: number; channels: 1 | 3; title: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const f = w.subarray(at * channels * k * k, (at + 1) * channels * k * k);
    let m = 1e-9;
    for (const v of f) m = Math.max(m, Math.abs(v));
    const px = ctx.createImageData(k, k);
    for (let i = 0; i < k * k; i++) for (let c = 0; c < 4; c++) px.data[4 * i + c] = c === 3 ? 255 : 127.5 + (127.5 * f[(channels === 3 ? c * k * k : 0) + i]) / m;
    ctx.putImageData(px, 0, 0);
  }, [w, at, k, channels]);
  return <canvas ref={ref} width={k} height={k} role="img" aria-label={title} className="block aspect-square w-full rounded border border-border" style={{ imageRendering: "pixelated" }} />;
}

/** One map as a small heat picture, on a scale shared by all maps of the layer (lo to hi). */
export function MapView({ data, at, n, lo, hi, title }: { data: Float32Array; at: number; n: number; lo: number; hi: number; title: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const px = ctx.createImageData(n, n);
    for (let i = 0; i < n * n; i++) {
      const [r, g, b] = heat((data[at * n * n + i] - lo) / (hi - lo || 1));
      px.data.set([r, g, b, 255], 4 * i);
    }
    ctx.putImageData(px, 0, 0);
  }, [data, at, n, lo, hi]);
  return <canvas ref={ref} width={n} height={n} role="img" aria-label={title} className="block aspect-square w-full rounded border border-border" style={{ imageRendering: "pixelated" }} />;
}
