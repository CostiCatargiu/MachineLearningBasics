"use client";

import type { Kernel } from "./image";
import { PixelMap } from "../digit/PixelMap";

function fmt(v: number) {
  if (Number.isInteger(v)) return String(v);
  return Math.abs(v) < 0.0005 ? "0.000" : v.toFixed(3);
}

function cellColor(v: number, maxAbs: number) {
  const t = maxAbs ? Math.min(1, Math.abs(v) / maxAbs) : 0;
  return v >= 0 ? `rgba(34,211,238,${(0.08 + 0.5 * t).toFixed(3)})` : `rgba(244,114,182,${(0.08 + 0.5 * t).toFixed(3)})`;
}

/** A kernel as a grid of numbers (up to 7 x 7) or as a small heatmap (larger kernels). */
export function KernelView({ kernel, label }: { kernel: Kernel; label?: string }) {
  const { size, data } = kernel;
  const maxAbs = Math.max(...data.map(Math.abs), 1e-9);
  return (
    <div className="flex flex-col items-center gap-1">
      {label && <p className="text-xs text-foreground/60">{label}</p>}
      {size <= 7 ? (
        <div
          className="grid gap-0.5 rounded-lg bg-inset p-1"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {data.map((v, i) => (
            <div
              key={i}
              className={`grid place-items-center rounded-sm font-mono text-foreground ${
                size <= 3 ? "h-9 w-12 text-sm" : size <= 5 ? "h-8 w-11 text-[11px]" : "h-7 w-10 text-[10px]"
              }`}
              style={{ background: cellColor(v, maxAbs) }}
            >
              {fmt(v)}
            </div>
          ))}
        </div>
      ) : (
        <div className="w-32 rounded-lg bg-inset p-1">
          <PixelMap
            data={Float32Array.from(data)}
            w={size}
            h={size}
            mode="diverging"
            size={128}
            title={`${size} × ${size} kernel`}
          />
        </div>
      )}
    </div>
  );
}
