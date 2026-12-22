"use client";

import { useId, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { DemoFrame, Slider, Button, seeded, gaussian } from "./ui";

type Pt = { id: number; x: number; y: number };
type Mode = "best" | "manual";

// Same number of pixels per unit on both axes, so a squared error is drawn as a real square.
const XMAX = 10;
const YMAX = 7;
const U = 48;
const ML = 34;
const MR = 12;
const MT = 12;
const MB = 30;
const PW = XMAX * U;
const PH = YMAX * U;
const VW = ML + PW + MR;
const VH = MT + PH + MB;
const MIN_POINTS = 2;
const MAX_POINTS = 30;

const sx = (x: number) => ML + x * U;
const sy = (y: number) => MT + PH - y * U;
const r2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startPoints(): Pt[] {
  const rand = seeded(5);
  return Array.from({ length: 8 }, (_, i) => {
    const x = 1 + i * 1.1 + rand() * 0.6;
    const y = 0.45 * x + 1.1 + gaussian(rand) * 0.55;
    return { id: i, x: r2(x), y: r2(clamp(y, 0.3, YMAX - 0.3)) };
  });
}

const START = startPoints();

function bestFit(pts: Pt[]) {
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n;
  const my = pts.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const p of pts) {
    sxx += (p.x - mx) ** 2;
    sxy += (p.x - mx) * (p.y - my);
  }
  const w = sxx > 1e-9 ? sxy / sxx : 0;
  return { w, b: my - w * mx };
}

const sse = (pts: Pt[], w: number, b: number) => pts.reduce((s, p) => s + (p.y - (w * p.x + b)) ** 2, 0);

const signed = (v: number) => (v < 0 ? `− ${Math.abs(v).toFixed(2)}` : `+ ${v.toFixed(2)}`);

export function LinearRegressionDemo({
  initialMode = "best",
  showSquares: initialSquares = true,
}: {
  initialMode?: Mode;
  showSquares?: boolean;
}) {
  const [pts, setPts] = useState<Pt[]>(START);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [mw, setMw] = useState(0);
  const [mb, setMb] = useState(3);
  const [squares, setSquares] = useState(initialSquares);
  const [drag, setDrag] = useState<number | null>(null);
  const lastTap = useRef<{ id: number; t: number } | null>(null);
  const clipId = `lr-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const best = useMemo(() => bestFit(pts), [pts]);
  const w = mode === "best" ? best.w : mw;
  const b = mode === "best" ? best.b : mb;
  const n = pts.length;
  const total = sse(pts, w, b);
  const mse = total / n;
  const bestMse = sse(pts, best.w, best.b) / n;

  const toData = (e: ReactPointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * VW;
    const vy = ((e.clientY - rect.top) / rect.height) * VH;
    return { x: (vx - ML) / U, y: (MT + PH - vy) / U };
  };

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const p = toData(e);
    const pid = (e.target as Element).getAttribute("data-pid");
    if (pid !== null) {
      const id = Number(pid);
      const last = lastTap.current;
      // A second tap on the same point within 350 ms removes it (works for mouse and touch).
      if (last && last.id === id && e.timeStamp - last.t < 350) {
        lastTap.current = null;
        setDrag(null);
        if (pts.length > MIN_POINTS) setPts(pts.filter((q) => q.id !== id));
        return;
      }
      lastTap.current = { id, t: e.timeStamp };
      e.currentTarget.setPointerCapture(e.pointerId);
      setDrag(id);
      return;
    }
    if (p.x < 0 || p.x > XMAX || p.y < 0 || p.y > YMAX || pts.length >= MAX_POINTS) return;
    const id = pts.reduce((m, q) => Math.max(m, q.id), -1) + 1;
    setPts([...pts, { id, x: r2(p.x), y: r2(p.y) }]);
    lastTap.current = null;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag(id);
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (drag === null) return;
    const p = toData(e);
    const x = r2(clamp(p.x, 0, XMAX));
    const y = r2(clamp(p.y, 0, YMAX));
    setPts((list) => list.map((q) => (q.id === drag ? { ...q, x, y } : q)));
  };

  const endDrag = () => setDrag(null);

  const snap = () => {
    setMw(r2(clamp(best.w, -1.5, 1.5)));
    setMb(Math.round(clamp(best.b, -2, 7) * 20) / 20);
  };

  const lineY = (x: number, lw: number, lb: number) => sy(clamp(lw * x + lb, -100, 100));

  return (
    <DemoFrame
      title="Fit a line through points"
      subtitle="The line predicts ŷ = w·x + b. Each pink segment is a residual: how far a point is from the line. The squares show the squared errors. The best-fit line makes their total area as small as possible."
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {(
          [
            ["best", "Best fit"],
            ["manual", "Manual"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setMode(k)}
            className={`rounded-md px-3 py-1 text-sm ${mode === k ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
          >
            {label}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-sm text-foreground/80">
          <input type="checkbox" checked={squares} onChange={(e) => setSquares(e.target.checked)} className="accent-accent" />
          Show squared errors
        </label>
      </div>

      <svg
        viewBox={`0 0 ${VW} ${VH}`}
        className="w-full cursor-crosshair touch-none select-none rounded-lg bg-inset text-foreground"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onContextMenu={(e) => e.preventDefault()}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={ML} y={MT} width={PW} height={PH} />
          </clipPath>
        </defs>

        {Array.from({ length: XMAX + 1 }, (_, i) => (
          <g key={`x${i}`}>
            <line x1={sx(i)} x2={sx(i)} y1={MT} y2={MT + PH} stroke="currentColor" strokeOpacity={0.07} />
            {i % 2 === 0 && (
              <text x={sx(i)} y={MT + PH + 16} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.55}>
                {i}
              </text>
            )}
          </g>
        ))}
        {Array.from({ length: YMAX + 1 }, (_, i) => (
          <g key={`y${i}`}>
            <line x1={ML} x2={ML + PW} y1={sy(i)} y2={sy(i)} stroke="currentColor" strokeOpacity={0.07} />
            {i % 2 === 0 && (
              <text x={ML - 8} y={sy(i) + 4} textAnchor="end" fontSize={11} fill="currentColor" fillOpacity={0.55}>
                {i}
              </text>
            )}
          </g>
        ))}
        <line x1={ML} x2={ML + PW} y1={MT + PH} y2={MT + PH} stroke="currentColor" strokeOpacity={0.35} />
        <line x1={ML} x2={ML} y1={MT} y2={MT + PH} stroke="currentColor" strokeOpacity={0.35} />
        <text x={ML + PW - 4} y={MT + PH - 6} textAnchor="end" fontSize={12} fill="currentColor" fillOpacity={0.6}>
          x
        </text>
        <text x={ML + 6} y={MT + 14} fontSize={12} fill="currentColor" fillOpacity={0.6}>
          y
        </text>

        <g clipPath={`url(#${clipId})`} pointerEvents="none">
          {squares &&
            pts.map((p) => {
              const yhat = w * p.x + b;
              const side = Math.abs(p.y - yhat) * U;
              const left = sx(p.x) + side > ML + PW;
              return (
                <rect
                  key={`s${p.id}`}
                  x={left ? sx(p.x) - side : sx(p.x)}
                  y={sy(Math.max(p.y, yhat))}
                  width={side}
                  height={side}
                  fill="#f472b6"
                  fillOpacity={0.2}
                  stroke="#f472b6"
                  strokeOpacity={0.6}
                />
              );
            })}
          {mode === "manual" && (
            <line
              x1={sx(0)}
              y1={lineY(0, best.w, best.b)}
              x2={sx(XMAX)}
              y2={lineY(XMAX, best.w, best.b)}
              stroke="currentColor"
              strokeOpacity={0.45}
              strokeWidth={2}
              strokeDasharray="7 6"
            />
          )}
          {pts.map((p) => (
            <line
              key={`r${p.id}`}
              x1={sx(p.x)}
              y1={sy(p.y)}
              x2={sx(p.x)}
              y2={lineY(p.x, w, b)}
              stroke="#f472b6"
              strokeWidth={2}
            />
          ))}
          <line x1={sx(0)} y1={lineY(0, w, b)} x2={sx(XMAX)} y2={lineY(XMAX, w, b)} stroke="#22d3ee" strokeWidth={3} />
        </g>

        {pts.map((p) => (
          <g key={p.id} className={drag === p.id ? "cursor-grabbing" : "cursor-grab"}>
            <circle
              cx={sx(p.x)}
              cy={sy(p.y)}
              r={drag === p.id ? 9 : 7}
              fill="#7c5cff"
              stroke="white"
              strokeWidth={1.5}
              pointerEvents="none"
            />
            <circle data-pid={p.id} cx={sx(p.x)} cy={sy(p.y)} r={15} fill="transparent" />
          </g>
        ))}
      </svg>
      <p className="mt-1.5 text-xs text-foreground/50">
        Drag a point to move it. Click empty space to add a point. Double-click a point to remove it.
      </p>

      <div className="mt-4 grid gap-5 md:grid-cols-2">
        <div className="space-y-3">
          {mode === "manual" ? (
            <>
              <Slider label="Slope w" value={mw} min={-1.5} max={1.5} step={0.01} onChange={setMw} />
              <Slider label="Intercept b" value={mb} min={-2} max={7} step={0.05} onChange={setMb} />
              <div className="flex flex-wrap gap-2">
                <Button onClick={snap}>Snap to best fit</Button>
                <Button onClick={() => setPts(START)}>Reset points</Button>
              </div>
              <p className="text-xs text-foreground/60">The dashed line is the best fit, for comparison.</p>
            </>
          ) : (
            <>
              <p className="text-sm text-foreground/70">
                The line is computed by least squares every time you move a point. Switch to Manual to choose w and b
                yourself and try to beat it.
              </p>
              <Button onClick={() => setPts(START)}>Reset points</Button>
            </>
          )}
        </div>
        <div className="rounded-lg bg-inset p-3 font-mono text-sm leading-7">
          <div>
            ŷ = <span className="text-cyan-300">{w.toFixed(2)}</span>·x {signed(b)}
          </div>
          <div className="text-foreground/60">MSE = (1/n) Σ (yᵢ − ŷᵢ)²</div>
          <div>
            = <span className="text-pink-300">{total.toFixed(2)}</span> / {n} ={" "}
            <span className="font-semibold">{mse.toFixed(3)}</span>
          </div>
          {mode === "manual" && (
            <div className="text-foreground/70">
              Best possible MSE: {bestMse.toFixed(3)}
              {mse <= bestMse * 1.01 + 0.001 && <span className="text-emerald-300"> ✓ you found it</span>}
            </div>
          )}
          <div className="font-sans text-xs text-foreground/50">
            {n} points. The pink number is the total area of the squares.
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
