"use client";

import { useEffect, useMemo, useState } from "react";
import { DemoFrame, Slider, Button } from "./ui";

const surfaces = {
  bowl: {
    label: "Simple bowl",
    f: (w: number) => 0.5 * (w - 1) ** 2 + 0.2,
    df: (w: number) => w - 1,
    tex: "L(w) = ½(w − 1)² + 0.2",
  },
  bumpy: {
    label: "Two valleys",
    f: (w: number) => 0.05 * w ** 4 - 0.6 * w ** 2 + 0.3 * w + 2,
    df: (w: number) => 0.2 * w ** 3 - 1.2 * w + 0.3,
    tex: "L(w) = 0.05w⁴ − 0.6w² + 0.3w + 2",
  },
} as const;

type SurfaceName = keyof typeof surfaces;

const W = 560;
const H = 300;
const XMIN = -4;
const XMAX = 4;

export function GradientDescent({ surface: initial = "bowl" }: { surface?: SurfaceName }) {
  const [surface, setSurface] = useState<SurfaceName>(initial);
  const [lr, setLr] = useState(0.3);
  const [start, setStart] = useState(-3.2);
  const [trail, setTrail] = useState<number[]>([-3.2]);
  const [playing, setPlaying] = useState(false);
  const s = surfaces[surface];

  const [ymin, ymax] = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i <= 200; i++) {
      const y = s.f(XMIN + (i / 200) * (XMAX - XMIN));
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
    }
    const pad = (hi - lo) * 0.08;
    return [lo - pad, hi + pad];
  }, [s]);

  const sx = (w: number) => ((w - XMIN) / (XMAX - XMIN)) * W;
  const sy = (y: number) => H - ((Math.min(Math.max(y, ymin - 50), ymax + 50) - ymin) / (ymax - ymin)) * H;

  const curve = useMemo(() => {
    let d = "";
    for (let i = 0; i <= 240; i++) {
      const w = XMIN + (i / 240) * (XMAX - XMIN);
      d += `${i ? "L" : "M"}${sx(w).toFixed(1)},${sy(s.f(w)).toFixed(1)}`;
    }
    return d;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, ymin, ymax]);

  const w = trail[trail.length - 1];
  const grad = s.df(w);
  const exploded = !Number.isFinite(w) || Math.abs(w) > 50;
  const converged = !exploded && trail.length > 2 && Math.abs(grad) < 1e-3;

  const reset = (from = start) => {
    setPlaying(false);
    setTrail([from]);
  };

  const step = () =>
    setTrail((t) => {
      const cur = t[t.length - 1];
      return [...t, cur - lr * s.df(cur)];
    });

  // Playback stops by itself once the ball has diverged, converged or taken 200 steps.
  const running = playing && !exploded && !converged && trail.length <= 200;

  useEffect(() => {
    if (!running) return;
    const id = setTimeout(
      () =>
        setTrail((t) => {
          const cur = t[t.length - 1];
          return [...t, cur - lr * s.df(cur)];
        }),
      350,
    );
    return () => clearTimeout(id);
  }, [running, trail, lr, s]);

  const inView = (v: number) => v >= XMIN && v <= XMAX;

  return (
    <DemoFrame
      title="Gradient descent, one step at a time"
      subtitle="The ball is the current weight w. Each step moves it against the slope: w ← w − η · L′(w). Try a tiny learning rate, then a huge one."
    >
      <div className="mb-3 flex flex-wrap gap-2">
        {(Object.keys(surfaces) as SurfaceName[]).map((k) => (
          <button
            key={k}
            onClick={() => {
              setSurface(k);
              reset();
            }}
            className={`rounded-md px-3 py-1 text-sm ${surface === k ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
          >
            {surfaces[k].label}
          </button>
        ))}
        <span className="ml-auto self-center font-mono text-sm text-foreground/60">{s.tex}</span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-lg bg-inset">
        <defs>
          <linearGradient id="gd-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#7c5cff" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#7c5cff" stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={`${curve}L${W},${H}L0,${H}Z`} fill="url(#gd-fill)" />
        <path d={curve} fill="none" stroke="#a78bfa" strokeWidth={3} />
        {trail.slice(0, -1).map((p, i) =>
          inView(p) && inView(trail[i + 1]) ? (
            <line
              key={i}
              x1={sx(p)}
              y1={sy(s.f(p))}
              x2={sx(trail[i + 1])}
              y2={sy(s.f(trail[i + 1]))}
              stroke="#fbbf24"
              strokeOpacity={0.7}
              strokeWidth={1.5}
            />
          ) : null,
        )}
        {trail.slice(0, -1).map((p, i) =>
          inView(p) ? <circle key={i} cx={sx(p)} cy={sy(s.f(p))} r={3} fill="#fbbf24" fillOpacity={0.6} /> : null,
        )}
        {!exploded && inView(w) && (
          <>
            {/* tangent line shows the slope the step follows */}
            <line
              x1={sx(w - 0.8)}
              y1={sy(s.f(w) - 0.8 * grad)}
              x2={sx(w + 0.8)}
              y2={sy(s.f(w) + 0.8 * grad)}
              stroke="#f472b6"
              strokeWidth={2}
            />
            <circle cx={sx(w)} cy={sy(s.f(w))} r={9} fill="#22d3ee" stroke="white" strokeWidth={2} className="transition-all duration-300" />
          </>
        )}
        {exploded && (
          <text x={W / 2} y={H / 2} textAnchor="middle" fill="#f87171" fontSize={22} fontWeight={700}>
            💥 Diverged: the learning rate is too large
          </text>
        )}
      </svg>

      <div className="mt-4 grid gap-5 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Learning rate η" value={lr} min={0.01} max={2.2} step={0.01} onChange={setLr} />
          <Slider
            label="Starting point w₀"
            value={start}
            min={-3.8}
            max={3.8}
            step={0.1}
            onChange={(v) => {
              setStart(v);
              reset(v);
            }}
            format={(v) => v.toFixed(1)}
          />
          <div className="flex gap-2">
            <Button primary onClick={() => setPlaying(!running)} disabled={exploded || converged}>
              {running ? "❚❚ Pause" : "▶ Play"}
            </Button>
            <Button onClick={step} disabled={exploded || running}>
              Step
            </Button>
            <Button onClick={() => reset()}>Reset</Button>
          </div>
        </div>
        <div className="rounded-lg bg-inset p-3 font-mono text-sm leading-7">
          <div>step: {trail.length - 1}</div>
          <div>w = {exploded ? "∞" : w.toFixed(4)}</div>
          <div>L(w) = {exploded ? "∞" : s.f(w).toFixed(4)}</div>
          <div>
            L′(w) = <span className="text-pink-300">{exploded ? "∞" : grad.toFixed(4)}</span>
          </div>
          {!exploded && (
            <div className="text-foreground/60">
              next w = {w.toFixed(3)} − {lr.toFixed(2)}·({grad.toFixed(3)}) = {(w - lr * grad).toFixed(3)}
            </div>
          )}
          {converged && <div className="text-emerald-300">✓ Converged: the slope is almost zero</div>}
        </div>
      </div>
    </DemoFrame>
  );
}
