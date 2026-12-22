"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DemoFrame, Slider } from "./ui";
import { centresInside, pool, renderPatch, shiftedIou, type Patch } from "./small22/shrink";

const WIN = 192; // input pixels shown around the object; divisible by 8, 16 and 32
const CENTRE = 99; // object centre in the window, slightly off the cell grid
const CANVAS = 384;
const STRIDES = [8, 16, 32] as const;
const INPUTS = [
  { w: 640, label: "Resized to 640" },
  { w: 1280, label: "Resized to 1280" },
  { w: 1920, label: "Full 1920 (or tiles)" },
];

function fmt(x: number) {
  return Number.isInteger(x) ? String(x) : x.toFixed(x < 10 ? 1 : 0);
}

function PatchCanvas({ patch, stride, a, b, label, sub }: { patch: Patch; stride: number; a: number; b: number; label: string; sub: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const n = patch.size;
    const px = CANVAS / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const i = (y * n + x) * 3;
        ctx.fillStyle = `rgb(${patch.data[i] | 0},${patch.data[i + 1] | 0},${patch.data[i + 2] | 0})`;
        ctx.fillRect(Math.floor(x * px), Math.floor(y * px), Math.ceil(px), Math.ceil(px));
      }
    }
    const k = CANVAS / WIN; // canvas pixels per input pixel
    if (stride > 1) {
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 1;
      for (let i = 1; i < n; i++) {
        const p = Math.round(i * px) + 0.5;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, CANVAS);
        ctx.moveTo(0, p);
        ctx.lineTo(CANVAS, p);
        ctx.stroke();
      }
    }
    // the true box
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(a * k, a * k, (b - a) * k, (b - a) * k);
    ctx.setLineDash([]);
    if (stride > 1) {
      for (let cy = 0; cy < n; cy++) {
        for (let cx = 0; cx < n; cx++) {
          const ux = (cx + 0.5) * stride;
          const uy = (cy + 0.5) * stride;
          const inside = ux > a && ux < b && uy > a && uy < b;
          ctx.beginPath();
          ctx.arc(ux * k, uy * k, inside ? 6 : 2.5, 0, Math.PI * 2);
          ctx.fillStyle = inside ? "#34d399" : "rgba(255,255,255,0.55)";
          ctx.fill();
          if (inside) {
            ctx.strokeStyle = "#0b0f19";
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }
      }
    }
  }, [patch, stride, a, b]);
  return (
    <figure className="min-w-0">
      <canvas ref={ref} width={CANVAS} height={CANVAS} className="aspect-square w-full rounded-lg border border-border" style={{ imageRendering: "pixelated" }} aria-label={`${label}: ${sub}`} role="img" />
      <figcaption className="mt-1 text-center text-xs leading-tight">
        <span className="font-semibold">{label}</span>
        <br />
        <span className="text-foreground/70">{sub}</span>
      </figcaption>
    </figure>
  );
}

export function ShrinkingObjectDemo() {
  const [size, setSize] = useState(48);
  const [inputW, setInputW] = useState(1920);
  const [shift, setShift] = useState(4);

  const s = (size * inputW) / 1920; // object side on the network input
  const a = CENTRE - s / 2;
  const b = CENTRE + s / 2;
  const input = useMemo(() => renderPatch(WIN, a, a, s), [a, s]);
  const pooled = useMemo(() => STRIDES.map((st) => pool(input, st)), [input]);
  const pts = STRIDES.map((st) => centresInside(a, b, st, WIN) ** 2);
  const inputH = Math.round((inputW * 1080) / 1920);
  const areaPct = ((s * s) / (inputW * inputH)) * 100;
  const iou = shiftedIou(s, shift);
  const iouLarge = shiftedIou(128, shift);

  // IoU sketch: the true box drawn 110 units wide, the shift scaled the same way
  const scale = 110 / s;
  const dx = Math.min(Math.round(shift * scale), 150);

  return (
    <DemoFrame
      title="Shrink an object through the strides"
      subtitle="A car on asphalt, drawn pixel by pixel. Each stride panel averages the input over its cells, a rough picture of what one feature-map cell summarises. Green dots are prediction points whose cell centre lies inside the box."
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Slider label="Car size in the 1920 × 1080 camera frame" value={size} min={8} max={128} step={1} onChange={setSize} format={(v) => `${v} px`} />
        <div>
          <p className="mb-1 text-sm text-foreground/80">What the network gets</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Network input">
            {INPUTS.map((o) => (
              <button
                key={o.w}
                type="button"
                aria-pressed={inputW === o.w}
                onClick={() => setInputW(o.w)}
                className={`rounded-lg px-3 py-1.5 text-sm transition ${inputW === o.w ? "bg-accent text-white" : "border border-border bg-soft text-foreground/85 hover:bg-soft-strong"}`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-3 text-sm" data-input-size>
        On the network input the car is <b className="font-mono">{fmt(s)} × {fmt(s)}</b> pixels, {fmt(Math.round(s * s))} pixels in all, or{" "}
        <b className="font-mono">{areaPct < 0.01 ? areaPct.toFixed(4) : areaPct.toFixed(3)} %</b> of the {inputW} × {inputH} image.
        {s * s < 1024 ? " COCO calls it small (under 32 × 32)." : s * s < 9216 ? " COCO calls it medium." : " COCO calls it large."}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <PatchCanvas patch={input} stride={1} a={a} b={b} label="Input pixels" sub={`${WIN} × ${WIN} px around the car`} />
        {STRIDES.map((st, i) => (
          <PatchCanvas key={st} patch={pooled[i]} stride={st} a={a} b={b} label={`Stride ${st} (P${Math.log2(st)})`} sub={`${fmt(s / st)} cells wide, ${pts[i]} points inside`} />
        ))}
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[22rem] text-sm" data-stride-table>
          <thead>
            <tr className="text-left text-foreground/70">
              <th className="py-1 pr-3 font-medium">Level</th>
              <th className="py-1 pr-3 font-medium">Grid for a 640 input</th>
              <th className="py-1 pr-3 font-medium">Car width in cells</th>
              <th className="py-1 font-medium">Points inside the box</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {STRIDES.map((st, i) => (
              <tr key={st} className="border-t border-border">
                <td className="py-1 pr-3">P{Math.log2(st)}, stride {st}</td>
                <td className="py-1 pr-3">
                  {640 / st} × {640 / st}
                </td>
                <td className="py-1 pr-3">{fmt(s / st)}</td>
                <td className={`py-1 ${pts[i] === 0 ? "text-[#f87171]" : ""}`}>{pts[i]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 grid items-center gap-4 rounded-xl border border-border bg-background/40 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div>
          <Slider label="Predicted box shifted sideways by" value={shift} min={1} max={8} step={1} onChange={setShift} format={(v) => `${v} px`} />
          <svg viewBox="0 0 300 150" className="mx-auto mt-2 h-auto w-full max-w-xs" role="img" aria-label={`True box and a box shifted by ${shift} pixels, drawn at the same scale`}>
            <rect x={20} y={20} width={110} height={110} fill="#22d3ee" fillOpacity={0.15} stroke="#22d3ee" strokeWidth={2} />
            <rect x={20} y={20} width={110} height={110} fill="#f472b6" fillOpacity={0.12} stroke="#f472b6" strokeWidth={2} strokeDasharray="6 4" style={{ transform: `translate(${dx}px, 0px)` }} />
            <text x={20} y={146} fontSize={12} fill="currentColor">
              true box ({fmt(s)} px)
            </text>
            <text x={290} y={14} fontSize={12} fill="currentColor" textAnchor="end">
              shift {shift} px
            </text>
          </svg>
        </div>
        <div className="space-y-3 text-sm" aria-live="polite">
          <p>
            IoU = ({fmt(s)} − {shift}) / ({fmt(s)} + {shift}) = <b className="font-mono text-lg" data-iou>{iou.toFixed(3)}</b>
          </p>
          <div className="flex flex-wrap gap-2">
            {[0.5, 0.75].map((t) => (
              <span
                key={t}
                data-threshold={t}
                data-pass={iou >= t}
                className={`rounded-full border px-3 py-1 font-medium ${iou >= t ? "border-[#34d399] text-[#34d399]" : "border-[#f87171] text-[#f87171]"}`}
              >
                {iou >= t ? "✓" : "✗"} IoU {t}
              </span>
            ))}
          </div>
          <p className="text-foreground/75">
            The same {shift}-pixel error on a 128-pixel box gives IoU <b className="font-mono">{iouLarge.toFixed(3)}</b>. To pass 0.75 the error must stay under {fmt(s / 7)} pixels
            for this car, and under 18.3 pixels for the 128-pixel box.
          </p>
        </div>
      </div>
    </DemoFrame>
  );
}
