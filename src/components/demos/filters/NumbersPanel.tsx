"use client";

import type { Kernel } from "../vision/image";

const MAX_SHOWN = 5;

function num(v: number, d: number) {
  const s = Math.abs(v) < 0.5 * 10 ** -d ? (0).toFixed(d) : v.toFixed(d);
  return s.replace("-", "−");
}

function Grid({ values, size, label, d, highlight }: { values: number[]; size: number; label: string; d: number; highlight?: (v: number, i: number) => string }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 font-sans text-[11px] text-foreground/60">{label}</p>
      <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
        {values.map((v, i) => (
          <span key={i} className={`rounded-sm px-0.5 text-center text-[11px] leading-5 text-foreground ${highlight ? highlight(v, i) : "bg-soft"}`}>
            {num(v, d)}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The centre n x n part of a size x size grid stored row by row. */
function centre(values: number[], size: number, n: number) {
  const off = (size - n) / 2;
  const out: number[] = [];
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) out.push(values[(a + off) * size + b + off]);
  return out;
}

/**
 * "Show the numbers" for one pixel: the input window, the kernel, the products and their sum.
 * For the median filter it shows the window sorted, with the middle value marked.
 */
export function NumbersPanel({
  x,
  y,
  window,
  kernel,
  output,
  median,
}: {
  x: number;
  y: number;
  window: number[];
  kernel: Kernel;
  output: number;
  median?: boolean;
}) {
  const size = kernel.size;
  const n = Math.min(size, MAX_SHOWN);
  const cut = size > n;
  const products = window.map((v, i) => v * kernel.data[i]);
  const sum = products.reduce((a, b) => a + b, 0);
  const sign = (v: number) => (v > 1e-9 ? "bg-cyan-400/20" : v < -1e-9 ? "bg-pink-400/20" : "bg-soft");

  if (median) {
    const sorted = [...window].sort((a, b) => a - b);
    return (
      <div className="flex flex-col gap-2 font-mono">
        <p className="font-sans text-foreground/70">
          Pixel ({x}, {y}). The median filter does not multiply: it sorts the 9 values and keeps the middle one, the 5th.
        </p>
        <div className="grid grid-cols-[minmax(0,9rem)_1fr] items-end gap-3">
          <Grid values={window} size={3} label="Input window" d={2} />
          <div className="min-w-0">
            <p className="mb-1 font-sans text-[11px] text-foreground/60">Sorted</p>
            <div className="flex flex-wrap gap-0.5">
              {sorted.map((v, i) => (
                <span key={i} className={`rounded-sm px-1 text-[11px] leading-5 ${i === 4 ? "bg-amber-300/30 font-bold text-foreground" : "bg-soft text-foreground/80"}`}>
                  {num(v, 2)}
                </span>
              ))}
            </div>
          </div>
        </div>
        <p className="font-sans">
          output = 5th value = <span className="font-mono font-bold text-accent-2">{num(output, 3)}</span>
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 font-mono">
      <p className="font-sans text-foreground/70">
        Pixel ({x}, {y}): multiply each input value by the kernel number at the same place, then add up the {size * size} products.
        {cut ? ` The kernel is ${size}×${size}; the grids show its centre ${n}×${n}.` : ""}
      </p>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Grid values={cut ? centre(window, size, n) : window} size={n} label="Input" d={2} />
        <Grid values={cut ? centre(kernel.data, size, n) : kernel.data} size={n} label="× kernel" d={n > 3 ? 2 : 3} highlight={(v) => sign(v)} />
        <Grid values={cut ? centre(products, size, n) : products} size={n} label="= products" d={n > 3 ? 2 : 3} highlight={(v) => sign(v)} />
      </div>
      <p className="font-sans">
        sum of the products = <span className="font-mono font-bold text-accent-2">{num(sum, 3)}</span>
        {Math.abs(sum - output) > 1e-3 ? <span className="text-foreground/60"> (output {num(output, 3)})</span> : null}
      </p>
    </div>
  );
}
