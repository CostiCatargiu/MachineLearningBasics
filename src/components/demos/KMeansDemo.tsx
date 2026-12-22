"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, DemoFrame, Slider } from "./ui";
import { K_PRESETS, assignAll, elbow, initCentres, makeKData, updateCentres, wcss, type KPreset } from "./classic5/kmeans";
import { useHydrated } from "./classic5/useHydrated";

const COLORS = ["#7c5cff", "#22d3ee", "#f472b6", "#fbbf24", "#34d399", "#fb923c", "#60a5fa", "#f87171"];

type Run = {
  centres: number[][];
  assign: number[] | null;
  next: "assign" | "update";
  /** WCSS after every step, assign or update. */
  history: number[];
  iter: number;
  done: boolean;
};

const fresh = (points: number[][], k: number, seed: number): Run => ({ centres: initCentres(points, k, seed), assign: null, next: "assign", history: [], iter: 0, done: false });

function stepRun(points: number[][], r: Run): Run {
  if (r.done) return r;
  if (r.next === "assign") {
    const a = assignAll(points, r.centres);
    const same = r.assign !== null && a.every((v, i) => v === r.assign![i]);
    if (same) return { ...r, done: true };
    return { ...r, assign: a, next: "update", history: [...r.history, wcss(points, a, r.centres)], iter: r.iter + 1 };
  }
  const centres = updateCentres(points, r.assign!, r.centres);
  return { ...r, centres, next: "assign", history: [...r.history, wcss(points, r.assign!, centres)] };
}

const PAD = 12;
const S = 300;
const toPx = (v: number) => PAD + (v / 10) * (S - 2 * PAD);
const toPy = (v: number) => S - PAD - (v / 10) * (S - 2 * PAD);
const rgb = (p: number[]) => `rgb(${p.map((v) => Math.round(Math.min(255, Math.max(0, v * 25.5)))).join(",")})`;
const f2 = (v: number) => v.toFixed(2);

export function KMeansDemo() {
  const [preset, setPreset] = useState<KPreset>("blobs3");
  const [k, setK] = useState(3);
  const [seed, setSeed] = useState(1);
  const data = useMemo(() => makeKData(preset), [preset]);
  const [run, setRun] = useState<Run>(() => fresh(makeKData("blobs3").points, 3, 1));
  const [playing, setPlaying] = useState(false);
  const hydrated = useHydrated();
  const isImage = !!data.image;
  const yDim = isImage ? 2 : 1;
  const isPlaying = playing && !run.done;

  useEffect(() => {
    if (!isPlaying) return;
    const t = window.setTimeout(() => setRun((r) => stepRun(data.points, r)), 650);
    return () => window.clearTimeout(t);
  }, [isPlaying, run, data]);

  const elbowVals = useMemo(() => (hydrated ? elbow(data.points) : null), [hydrated, data]);

  const restart = (p: KPreset, kk: number, s: number) => {
    setPlaying(false);
    setRun(fresh(makeKData(p).points, kk, s));
  };

  const pick = (on: boolean) => `rounded-md px-2.5 py-1 text-xs font-medium ${on ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`;
  const current = run.history.length ? run.history[run.history.length - 1] : null;
  const status = run.done
    ? `Converged after ${run.iter} iteration${run.iter === 1 ? "" : "s"}: no point changed its centre.`
    : run.next === "assign"
      ? run.iter === 0
        ? `${k} centre${k === 1 ? "" : "s"} placed on random points. Next: assign every point to its nearest centre.`
        : `Iteration ${run.iter}: centres moved to the means. Next: assign again.`
      : `Iteration ${run.iter}: points assigned. Next: move each centre to the mean of its points.`;

  // the WCSS chart
  const H = run.history;
  const hMax = Math.max(...H, 1e-9);
  const CW = 300;
  const CH = 110;
  const hx = (i: number) => 34 + (i / Math.max(H.length - 1, 1)) * (CW - 46);
  const hy = (v: number) => CH - 22 - (v / hMax) * (CH - 36);

  // the elbow chart
  const eMax = elbowVals ? Math.max(...elbowVals) : 1;
  const ex = (i: number) => 34 + (i / 7) * (CW - 46);
  const ey = (v: number) => CH - 22 - (v / eMax) * (CH - 36);

  return (
    <DemoFrame title="k-means, step by step" subtitle="Each Step either assigns every point to its nearest centre or moves every centre to the mean of its points. Watch the sum of squared distances fall.">
      <div className="grid items-start gap-6 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox={`0 0 ${S} ${S}`} className="mx-auto w-full max-w-[420px] rounded-lg bg-inset text-foreground" data-testid="km-plot">
            {isImage && (
              <g fontSize={11} fill="currentColor" opacity={0.6}>
                <text x={S - 8} y={S - 4} textAnchor="end">
                  red →
                </text>
                <text x={6} y={14}>
                  ↑ blue
                </text>
              </g>
            )}
            {run.assign &&
              data.points.map((p, i) => {
                const c = run.centres[run.assign![i]];
                return <line key={`l${i}`} x1={toPx(p[0])} y1={toPy(p[yDim])} x2={toPx(c[0])} y2={toPy(c[yDim])} stroke={COLORS[run.assign![i]]} strokeOpacity={0.28} strokeWidth={1} />;
              })}
            {data.points.map((p, i) => (
              <circle
                key={i}
                cx={toPx(p[0])}
                cy={toPy(p[yDim])}
                r={isImage ? 3 : 3.6}
                fill={isImage ? rgb(p) : run.assign ? COLORS[run.assign[i]] : "currentColor"}
                fillOpacity={isImage || run.assign ? 0.95 : 0.4}
                stroke={run.assign ? COLORS[run.assign[i]] : "none"}
                strokeWidth={isImage ? 1 : 0}
              />
            ))}
            {run.centres.map((c, j) => (
              <g key={`c${j}`} style={{ transform: `translate(${toPx(c[0]).toFixed(2)}px, ${toPy(c[yDim]).toFixed(2)}px)`, transition: "transform 450ms ease" }}>
                <rect x={-8} y={-8} width={16} height={16} transform="rotate(45)" fill={isImage ? rgb(c) : COLORS[j]} stroke="currentColor" strokeWidth={2} />
              </g>
            ))}
          </svg>
          {data.image && (
            <div className="mx-auto mt-3 grid max-w-[420px] grid-cols-2 gap-3 text-center text-[11px] text-foreground/60">
              {[false, true].map((quant) => (
                <div key={String(quant)}>
                  <svg viewBox={`0 0 ${data.image!.w} ${data.image!.h}`} className="w-full rounded" shapeRendering="crispEdges" data-testid={quant ? "km-quant" : undefined}>
                    {data.points.map((p, i) => (
                      <rect key={i} x={i % data.image!.w} y={Math.floor(i / data.image!.w)} width={1.02} height={1.02} fill={rgb(quant && run.assign ? run.centres[run.assign[i]] : p)} />
                    ))}
                  </svg>
                  <div className="mt-1">{quant ? `with only ${k} colour${k === 1 ? "" : "s"} (the centres)` : `original, ${data.points.length} pixels`}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap gap-1.5" data-testid="km-presets">
            {K_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={pick(preset === p.id)}
                onClick={() => {
                  // the picture needs more colours than the blobs need clusters
                  const kk = p.id === "image" && k < 6 ? 6 : k;
                  setPreset(p.id);
                  setK(kk);
                  restart(p.id, kk, seed);
                }}
              >
                {p.name}
              </button>
            ))}
          </div>
          <Slider
            label="k, the number of clusters"
            value={k}
            min={1}
            max={8}
            step={1}
            onChange={(v) => {
              setK(v);
              restart(preset, v, seed);
            }}
            format={(v) => String(v)}
          />
          <div className="flex flex-wrap gap-2">
            <Button primary onClick={() => setRun((r) => stepRun(data.points, r))} disabled={run.done || isPlaying}>
              Step
            </Button>
            <Button onClick={() => setPlaying(!isPlaying)} disabled={run.done}>
              {isPlaying ? "Pause" : "Play"}
            </Button>
            <Button onClick={() => restart(preset, k, seed)}>Reset</Button>
            <Button
              onClick={() => {
                setSeed(seed + 1);
                restart(preset, k, seed + 1);
              }}
            >
              New random start
            </Button>
          </div>
          <p className="min-h-10 text-sm text-foreground/80" data-testid="km-status" aria-live="polite">
            {status}
          </p>

          <div className="rounded-lg bg-inset p-3">
            <div className="mb-1 flex justify-between text-xs text-foreground/70">
              <span>Sum of squared distances (WCSS) after each step</span>
              <span className="font-mono text-accent-2" data-testid="km-wcss">
                {current === null ? "not yet" : f2(current)}
              </span>
            </div>
            <svg viewBox={`0 0 ${CW} ${CH}`} className="w-full text-foreground">
              <line x1={34} x2={CW - 10} y1={CH - 22} y2={CH - 22} stroke="currentColor" strokeOpacity={0.3} />
              {H.length > 1 && <polyline points={H.map((v, i) => `${hx(i).toFixed(1)},${hy(v).toFixed(1)}`).join(" ")} fill="none" stroke="#22d3ee" strokeWidth={2} />}
              {H.map((v, i) => (
                <circle key={i} cx={hx(i)} cy={hy(v)} r={3} fill={i % 2 === 0 ? "#7c5cff" : "#22d3ee"} />
              ))}
              <text x={34} y={CH - 6} fontSize={11} fill="currentColor" opacity={0.6}>
                {H.length ? "violet: after assign, cyan: after update" : "press Step"}
              </text>
            </svg>
          </div>

          <div className="rounded-lg bg-inset p-3">
            <div className="mb-1 text-xs text-foreground/70">Elbow chart: the best WCSS of 5 starts for each k</div>
            <svg viewBox={`0 0 ${CW} ${CH}`} className="w-full text-foreground" data-testid="km-elbow" data-values={elbowVals?.map((v) => v.toFixed(1)).join(",")}>
              <line x1={34} x2={CW - 10} y1={CH - 22} y2={CH - 22} stroke="currentColor" strokeOpacity={0.3} />
              {elbowVals && <polyline points={elbowVals.map((v, i) => `${ex(i).toFixed(1)},${ey(v).toFixed(1)}`).join(" ")} fill="none" stroke="#fbbf24" strokeWidth={2} />}
              {elbowVals?.map((v, i) => (
                <g key={i}>
                  <circle cx={ex(i)} cy={ey(v)} r={i + 1 === k ? 5.5 : 3.5} fill={i + 1 === k ? "#f472b6" : "#fbbf24"} stroke={i + 1 === k ? "currentColor" : "none"} />
                </g>
              ))}
              {Array.from({ length: 8 }, (_, i) => (
                <text key={i} x={ex(i)} y={CH - 6} fontSize={11} textAnchor="middle" fill="currentColor" opacity={i + 1 === k ? 1 : 0.6} fontWeight={i + 1 === k ? 700 : 400}>
                  {i + 1}
                </text>
              ))}
              <text x={CW - 10} y={14} fontSize={11} fill="currentColor" opacity={0.6} textAnchor="end">
                WCSS
              </text>
            </svg>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
