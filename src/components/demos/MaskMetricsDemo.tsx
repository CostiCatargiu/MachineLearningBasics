"use client";

import { useRef, useState, type PointerEvent } from "react";
import { DemoFrame, Button } from "./ui";
import { maskScores } from "./seg22/metrics";

const N = 12;
const CELL = 24;
const SIZE = N * CELL;

const GREEN = "#34d399";
const PINK = "#f472b6";
const AMBER = "#fbbf24";

type Grid = number[];

const empty = (): Grid => Array(N * N).fill(0);
const rect = (r0: number, r1: number, c0: number, c1: number): Grid => {
  const g = empty();
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) g[r * N + c] = 1;
  return g;
};
const fromCells = (cells: [number, number][]): Grid => {
  const g = empty();
  for (const [r, c] of cells) g[r * N + c] = 1;
  return g;
};

const BIG = rect(3, 7, 3, 7);
const SMALL = fromCells([
  [8, 8],
  [8, 9],
  [9, 7],
  [9, 8],
  [9, 9],
  [10, 8],
  [10, 9],
]);

const PRESETS: { id: string; label: string; gt: Grid; pred: Grid; note: string }[] = [
  { id: "perfect", label: "Perfect", gt: BIG, pred: BIG, note: "The prediction covers exactly the true 5 × 5 square: every score is 1." },
  { id: "shifted", label: "Shifted", gt: BIG, pred: rect(3, 7, 4, 8), note: "The same square moved one column to the right: one column is missed and one is extra." },
  { id: "big", label: "Too big", gt: BIG, pred: rect(2, 8, 2, 8), note: "A 7 × 7 prediction around the 5 × 5 object: every object pixel is found, but 24 pixels are extra." },
  { id: "missed", label: "Small object missed", gt: SMALL, pred: empty(), note: "A 7-pixel object and an empty prediction: pixel accuracy is still about 95 %, IoU and Dice are 0." },
];

const pct = (v: number) => `${(v * 100).toFixed(1)} %`;

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-foreground/80">{label}</span>
        <span className="font-mono font-semibold">{value.toFixed(3)}</span>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-soft-strong">
        <div className="h-full rounded-full transition-all" style={{ width: `${value * 100}%`, background: color }} />
      </div>
    </div>
  );
}

/** Paint a predicted mask on a 12 × 12 grid and compare it with the true mask: TP, FP, FN, IoU, Dice and pixel accuracy. */
export function MaskMetricsDemo() {
  const [preset, setPreset] = useState(1);
  const [gt, setGt] = useState<Grid>(PRESETS[1].gt);
  const [pred, setPred] = useState<Grid>(PRESETS[1].pred);
  const paint = useRef<{ value: number; last: number } | null>(null);
  const s = maskScores(pred, gt);

  const choose = (i: number) => {
    setPreset(i);
    setGt(PRESETS[i].gt);
    setPred(PRESETS[i].pred);
  };

  const cellAt = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const c = Math.floor(((e.clientX - box.left) / box.width) * N);
    const r = Math.floor(((e.clientY - box.top) / box.height) * N);
    return r >= 0 && r < N && c >= 0 && c < N ? r * N + c : -1;
  };
  const set = (idx: number, value: number) => setPred((p) => (p[idx] === value ? p : p.map((v, i) => (i === idx ? value : v))));

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    const idx = cellAt(e);
    if (idx < 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const value = pred[idx] ? 0 : 1;
    paint.current = { value, last: idx };
    setPreset(-1);
    set(idx, value);
  };
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!paint.current) return;
    const idx = cellAt(e);
    if (idx < 0 || idx === paint.current.last) return;
    paint.current.last = idx;
    set(idx, paint.current.value);
  };
  const onUp = () => {
    paint.current = null;
  };

  const trap = s.accuracy >= 0.9 && s.iou < 0.5;

  return (
    <DemoFrame title="Mask IoU, Dice and pixel accuracy" subtitle="Click or drag on the grid to paint or erase the predicted mask. Colours compare it with the true mask.">
      <div className="mb-4 flex flex-wrap gap-2">
        {PRESETS.map((p, i) => (
          <Button key={p.id} onClick={() => choose(i)} primary={preset === i}>
            {p.label}
          </Button>
        ))}
        <Button onClick={() => { setPreset(-1); setPred(empty()); }}>Clear prediction</Button>
      </div>

      <div className="flex flex-wrap items-start gap-6">
        <div className="w-full max-w-[300px]">
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="h-auto w-full cursor-crosshair touch-none select-none text-foreground"
            role="img"
            aria-label={`A 12 by 12 grid. ${s.tp} true positive, ${s.fp} false positive and ${s.fn} false negative pixels.`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            {gt.map((g, i) => {
              const p = pred[i];
              const r = Math.floor(i / N);
              const c = i % N;
              const fill = p && g ? GREEN : p ? PINK : g ? AMBER : "currentColor";
              const op = p && g ? 0.75 : p ? 0.6 : g ? 0.45 : 0.04;
              return <rect key={i} x={c * CELL} y={r * CELL} width={CELL} height={CELL} fill={fill} fillOpacity={op} stroke="currentColor" strokeOpacity={0.18} />;
            })}
            {gt.map((g, i) =>
              g ? (
                <rect key={`g${i}`} x={(i % N) * CELL + 3} y={Math.floor(i / N) * CELL + 3} width={CELL - 6} height={CELL - 6} fill="none" stroke="currentColor" strokeOpacity={0.55} strokeWidth={1.5} strokeDasharray="3 3" pointerEvents="none" />
              ) : null,
            )}
          </svg>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/80">
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: GREEN }} />TP: both</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: PINK }} />FP: extra</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm opacity-70" style={{ background: AMBER }} />FN: missed</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm border border-dashed border-foreground/60" />true mask</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 basis-64 space-y-3">
          <div className="grid grid-cols-4 gap-2 text-center text-sm">
            {[
              ["TP", s.tp, "text-emerald-700 dark:text-emerald-300"],
              ["FP", s.fp, "text-pink-700 dark:text-pink-300"],
              ["FN", s.fn, "text-amber-700 dark:text-amber-300"],
              ["TN", s.tn, "text-foreground/70"],
            ].map(([k, v, col]) => (
              <div key={k as string} className="rounded-lg border border-border bg-soft px-1 py-2">
                <div className={`text-xs font-semibold ${col}`}>{k}</div>
                <div className="font-mono text-lg font-semibold">{v}</div>
              </div>
            ))}
          </div>
          <Bar label="IoU = TP / (TP + FP + FN)" value={s.iou} color="#7c5cff" />
          <Bar label="Dice = 2TP / (2TP + FP + FN)" value={s.dice} color="#22d3ee" />
          <Bar label="Pixel accuracy = (TP + TN) / 144" value={s.accuracy} color="#94a3b8" />
          <p className="font-mono text-xs text-foreground/70">
            IoU = {s.tp} / {s.tp + s.fp + s.fn} · Dice = {2 * s.tp} / {2 * s.tp + s.fp + s.fn} · accuracy = {s.tp + s.tn} / 144 = {pct(s.accuracy)}
          </p>
          <p className="font-mono text-xs text-foreground/70">
            check: 2 · IoU / (1 + IoU) = {((2 * s.iou) / (1 + s.iou)).toFixed(3)}
          </p>
          <p className={`rounded-lg border px-3 py-2 text-sm ${trap ? "border-pink-400/50 bg-pink-400/10" : "border-border bg-soft"}`}>
            {trap ? "Pixel accuracy looks high only because most pixels are background. IoU and Dice show the object is mostly missed. " : ""}
            {preset >= 0 ? PRESETS[preset].note : "Your own prediction. Paint more cells to see how each score changes."}
          </p>
        </div>
      </div>
    </DemoFrame>
  );
}
