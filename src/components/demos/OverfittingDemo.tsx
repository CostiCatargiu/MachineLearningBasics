"use client";

import { useId, useMemo, useState } from "react";
import { DemoFrame, Slider, Button, seeded, gaussian } from "./ui";

const N = 15;
const MAX_DEG = 12;
const LAMBDAS = [0, 1e-6, 1e-5, 1e-4, 1e-3, 1e-2, 1e-1, 1];
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶" };

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
const truth = (x: number) => 0.8 * Math.sin(2 * Math.PI * x);

type Sample = { x: number; z: number };

// Training x: one point per strip of [0, 1] at a random spot, so some gaps are wide.
// Validation x: closer to an even grid, so it checks the curve everywhere.
// z is a standard normal draw, scaled later by the noise slider.
function makeSamples(seed: number, jitter: number): Sample[] {
  const rand = seeded(seed);
  const pad = (1 - jitter) / 2;
  return Array.from({ length: N }, (_, i) => ({ x: r4((i + pad + jitter * rand()) / N), z: r4(gaussian(rand)) }));
}

// Inputs are mapped to [-1, 1] so the powers x⁰ … x¹² stay between -1 and 1.
function features(x: number, d: number) {
  const t = 2 * x - 1;
  const row = [1];
  for (let k = 1; k <= d; k++) row.push(row[k - 1] * t);
  return row;
}

// Gaussian elimination with partial pivoting. A tiny pivot means the column adds nothing: its weight stays 0.
function solve(A: number[][], rhs: number[]) {
  const n = rhs.length;
  const M = A.map((row, i) => [...row, rhs[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    if (Math.abs(M[c][c]) < 1e-14) continue;
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const w = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    if (Math.abs(M[r][r]) < 1e-14) continue;
    let s = M[r][n];
    for (let k = r + 1; k < n; k++) s -= M[r][k] * w[k];
    w[r] = s / M[r][r];
  }
  return w;
}

// Ridge regression: (XᵀX + λI)w = Xᵀy, without a penalty on the bias w₀.
function fit(xs: number[], ys: number[], d: number, lambda: number) {
  const p = d + 1;
  const A = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const rhs = new Array<number>(p).fill(0);
  xs.forEach((x, n) => {
    const f = features(x, d);
    for (let i = 0; i < p; i++) {
      rhs[i] += f[i] * ys[n];
      for (let j = 0; j < p; j++) A[i][j] += f[i] * f[j];
    }
  });
  for (let i = 1; i < p; i++) A[i][i] += lambda;
  return solve(A, rhs);
}

const predict = (w: number[], x: number) => features(x, w.length - 1).reduce((s, f, i) => s + f * w[i], 0);
const mseOf = (w: number[], xs: number[], ys: number[]) => xs.reduce((s, x, i) => s + (ys[i] - predict(w, x)) ** 2, 0) / xs.length;

// Fit chart
const FW = 380;
const FH = 280;
const FL = 34;
const FR = 10;
const FT = 10;
const FB = 28;
const YLIM = 1.8;
// Pixel positions are rounded: Math.log10 and Math.sin can differ in the last digit between server and browser.
const px2 = (v: number) => Math.round(v * 100) / 100;
const fx = (x: number) => px2(FL + x * (FW - FL - FR));
const fy = (y: number) => px2(FT + ((YLIM - y) / (2 * YLIM)) * (FH - FT - FB));

// Error chart, log scale from 0.0001 to 10
const EL = 46;
const ER = 10;
const ET = 10;
const EB = 34;
const ELO = -4;
const EHI = 1;
const ex = (d: number) => EL + (d / MAX_DEG) * (FW - EL - ER);
const ey = (mse: number) => {
  const l = Math.min(EHI, Math.max(ELO, Math.log10(Math.max(mse, 1e-12))));
  return px2(ET + ((EHI - l) / (EHI - ELO)) * (FH - ET - EB));
};

const lambdaLabel = (i: number) =>
  i === 0
    ? "0"
    : LAMBDAS[i] === 1
      ? "1"
      : `10${String(Math.round(Math.log10(LAMBDAS[i])))
          .split("")
          .map((c) => SUP[c])
          .join("")}`;

export function OverfittingDemo({
  initialDegree = 3,
  initialNoise = 0.2,
}: {
  initialDegree?: number;
  initialNoise?: number;
}) {
  const [degree, setDegree] = useState(initialDegree);
  const [li, setLi] = useState(0);
  const [noise, setNoise] = useState(initialNoise);
  // Sample 6 is a clear example: degree 3 fits well, degree 12 swings far off, and λ = 10⁻⁴ fixes it.
  const [seed, setSeed] = useState(6);
  const [showTruth, setShowTruth] = useState(true);
  const clipId = `of-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const data = useMemo(() => {
    const tr = makeSamples(3 + seed * 31, 1);
    const va = makeSamples(17 + seed * 31, 0.8);
    const ys = (s: Sample[]) => s.map((p) => r4(truth(p.x) + noise * p.z));
    return { tx: tr.map((p) => p.x), ty: ys(tr), vx: va.map((p) => p.x), vy: ys(va) };
  }, [seed, noise]);

  // Errors for every penalty and degree: the chart shows the current penalty, the status compares with the overall best.
  const table = useMemo(
    () =>
      LAMBDAS.map((l) =>
        Array.from({ length: MAX_DEG + 1 }, (_, d) => {
          const w = fit(data.tx, data.ty, d, l);
          return { w, train: mseOf(w, data.tx, data.ty), val: mseOf(w, data.vx, data.vy) };
        }),
      ),
    [data],
  );

  const errors = table[li];
  const cur = errors[degree];
  const bestDeg = errors.reduce((b, e, d) => (e.val < errors[b].val - 1e-12 ? d : b), 0);
  const bestVal = errors[bestDeg].val;
  const overall = table.flat().reduce((b, e) => (e.val < b.val ? e : b));

  // Good: validation error close to the best any setting reaches.
  // Otherwise the curve is too flexible (fits the training points better than the best model) or too rigid.
  const status =
    cur.val <= overall.val * 1.5 + 0.01
      ? { label: "Good fit", cls: "text-emerald-300", text: "Validation error is close to the best any setting here reaches." }
      : cur.train < overall.train
        ? {
            label: "Overfitting",
            cls: "text-pink-300",
            text: "Training error is low, but validation error is much higher. The curve follows the noise.",
          }
        : { label: "Underfitting", cls: "text-amber-300", text: "Both errors are high. The curve is too simple for the data." };

  const curve = useMemo(() => {
    let d = "";
    for (let i = 0; i <= 240; i++) {
      const x = i / 240;
      const y = Math.min(2000, Math.max(-2000, fy(predict(cur.w, x))));
      d += `${i ? "L" : "M"}${fx(x).toFixed(1)},${y.toFixed(1)}`;
    }
    return d;
  }, [cur]);

  const truePath = useMemo(() => {
    let d = "";
    for (let i = 0; i <= 120; i++) {
      const x = i / 120;
      d += `${i ? "L" : "M"}${fx(x).toFixed(1)},${fy(truth(x)).toFixed(1)}`;
    }
    return d;
  }, []);

  const errLine = (k: "train" | "val") => errors.map((e, d) => `${d ? "L" : "M"}${ex(d).toFixed(1)},${ey(e[k]).toFixed(1)}`).join("");

  return (
    <DemoFrame
      title="Underfitting and overfitting"
      subtitle="Fit a polynomial to the filled training points. The hollow validation points are not used for fitting, only for checking. Raise the degree and watch the two errors."
    >
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <svg viewBox={`0 0 ${FW} ${FH}`} className="w-full rounded-lg bg-inset text-foreground">
            <defs>
              <clipPath id={clipId}>
                <rect x={FL} y={FT} width={FW - FL - FR} height={FH - FT - FB} />
              </clipPath>
            </defs>
            {[-1.5, -1, -0.5, 0, 0.5, 1, 1.5].map((v) => (
              <g key={v}>
                <line x1={FL} x2={FW - FR} y1={fy(v)} y2={fy(v)} stroke="currentColor" strokeOpacity={v === 0 ? 0.2 : 0.07} />
                {Number.isInteger(v) && (
                  <text x={FL - 6} y={fy(v) + 4} textAnchor="end" fontSize={11} fill="currentColor" fillOpacity={0.55}>
                    {v}
                  </text>
                )}
              </g>
            ))}
            {[0, 0.25, 0.5, 0.75, 1].map((v) => (
              <g key={v}>
                <line x1={fx(v)} x2={fx(v)} y1={FT} y2={FH - FB} stroke="currentColor" strokeOpacity={0.07} />
                <text x={fx(v)} y={FH - FB + 16} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.55}>
                  {v}
                </text>
              </g>
            ))}
            <rect x={FL} y={FT} width={FW - FL - FR} height={FH - FT - FB} fill="none" stroke="currentColor" strokeOpacity={0.25} />
            <g clipPath={`url(#${clipId})`}>
              {showTruth && (
                <path d={truePath} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray="6 5" />
              )}
              <path d={curve} fill="none" stroke="#7c5cff" strokeWidth={3} />
            </g>
            {data.vx.map((x, i) => (
              <circle key={`v${i}`} cx={fx(x)} cy={fy(data.vy[i])} r={4.5} fill="none" stroke="#f472b6" strokeWidth={2} />
            ))}
            {data.tx.map((x, i) => (
              <circle key={`t${i}`} cx={fx(x)} cy={fy(data.ty[i])} r={5} fill="#22d3ee" stroke="white" strokeWidth={1} />
            ))}
          </svg>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/70">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#22d3ee]" /> training
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#f472b6]" /> validation
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 bg-[#7c5cff]" /> fitted curve
            </span>
            {showTruth && (
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-4 border-t-2 border-dashed border-foreground/50" /> true function
              </span>
            )}
          </div>
        </div>

        <div>
          <svg viewBox={`0 0 ${FW} ${FH}`} className="w-full rounded-lg bg-inset text-foreground">
            {[0.0001, 0.001, 0.01, 0.1, 1, 10].map((v) => (
              <g key={v}>
                <line x1={EL} x2={FW - ER} y1={ey(v)} y2={ey(v)} stroke="currentColor" strokeOpacity={0.08} />
                <text x={EL - 6} y={ey(v) + 4} textAnchor="end" fontSize={11} fill="currentColor" fillOpacity={0.55}>
                  {v}
                </text>
              </g>
            ))}
            {errors.map((_, d) => (
              <text key={d} x={ex(d)} y={FH - EB + 16} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.55}>
                {d}
              </text>
            ))}
            <text x={(EL + FW - ER) / 2} y={FH - 4} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.7}>
              degree
            </text>
            <rect x={EL} y={ET} width={FW - EL - ER} height={FH - ET - EB} fill="none" stroke="currentColor" strokeOpacity={0.25} />
            <rect
              x={ex(bestDeg) - 9}
              y={ET}
              width={18}
              height={FH - ET - EB}
              fill="#34d399"
              fillOpacity={0.15}
            />
            <text x={ex(bestDeg)} y={ET + 12} textAnchor="middle" fontSize={10} fill="#34d399" fontWeight={600}>
              best
            </text>
            <line x1={ex(degree)} x2={ex(degree)} y1={ET} y2={FH - EB} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="3 3" />
            <path d={errLine("train")} fill="none" stroke="#22d3ee" strokeWidth={2.5} />
            <path d={errLine("val")} fill="none" stroke="#f472b6" strokeWidth={2.5} />
            {errors.map((e, d) => (
              <g key={d}>
                <circle cx={ex(d)} cy={ey(e.train)} r={d === degree ? 5.5 : 2.5} fill="#22d3ee" />
                <circle cx={ex(d)} cy={ey(e.val)} r={d === degree ? 5.5 : 2.5} fill="#f472b6" />
              </g>
            ))}
          </svg>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/70">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 bg-[#22d3ee]" /> training error
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 bg-[#f472b6]" /> validation error
            </span>
            <span>MSE, log scale</span>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Polynomial degree d" value={degree} min={0} max={MAX_DEG} step={1} onChange={setDegree} format={(v) => v.toFixed(0)} />
          <Slider label="L2 strength λ" value={li} min={0} max={LAMBDAS.length - 1} step={1} onChange={setLi} format={lambdaLabel} />
          <Slider label="Noise" value={noise} min={0} max={0.4} step={0.05} onChange={setNoise} />
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => setSeed((s) => s + 1)}>New data</Button>
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input type="checkbox" checked={showTruth} onChange={(e) => setShowTruth(e.target.checked)} className="accent-accent" />
              Show true function
            </label>
          </div>
        </div>
        <div className="rounded-lg bg-inset p-3 text-sm">
          <div className={`text-lg font-semibold ${status.cls}`}>{status.label}</div>
          <p className="mt-1 text-foreground/70">{status.text}</p>
          <div className="mt-2 font-mono leading-7">
            <div>
              training MSE: <span className="text-cyan-300">{cur.train.toFixed(4)}</span>
            </div>
            <div>
              validation MSE: <span className="text-pink-300">{cur.val.toFixed(4)}</span>
            </div>
            <div className="text-foreground/60">best degree for this λ: {bestDeg}</div>
            <div className="text-foreground/60">its validation MSE: {bestVal.toFixed(4)}</div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
