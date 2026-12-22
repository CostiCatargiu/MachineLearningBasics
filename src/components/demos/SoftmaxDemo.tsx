"use client";

import { useState } from "react";
import { Tex } from "../content/Tex";
import { DemoFrame, Slider, Button } from "./ui";

const CLASSES = [
  { emoji: "🐱", label: "cat", color: "#f472b6" },
  { emoji: "🐶", label: "dog", color: "#fbbf24" },
  { emoji: "🐦", label: "bird", color: "#34d399" },
  { emoji: "🐟", label: "fish", color: "#22d3ee" },
];

function softmax(z: number[], T: number) {
  const s = z.map((v) => v / T);
  const m = Math.max(...s);
  const e = s.map((v) => Math.exp(v - m));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
}

/** Short number for the table and formula: 3 significant digits, exponent form when huge or tiny. */
function num(v: number) {
  if (v === 0) return "0";
  if (v >= 1e4 || v < 1e-3) {
    const [m, e] = v.toExponential(2).split("e");
    return `${m}e${Number(e)}`;
  }
  return v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(v >= 1 ? 2 : 3);
}

function texNum(v: number) {
  const s = num(v);
  if (!s.includes("e")) return s;
  const [m, e] = s.split("e");
  return `${m}\\times10^{${e}}`;
}

const pct = (p: number) => (p >= 0.9995 ? "100" : p < 0.001 ? (p * 100).toFixed(2) : (p * 100).toFixed(1));

// Plot of -log(p) for the loss curve.
const LW = 320;
const LH = 170;
const PL = { l: 34, r: 12, t: 12, b: 30 };
const PMIN = 0.005;
const YMAX = -Math.log(PMIN);
const lx = (p: number) => PL.l + p * (LW - PL.l - PL.r);
const ly = (v: number) => PL.t + (1 - Math.min(v, YMAX) / YMAX) * (LH - PL.t - PL.b);
const LOSS_CURVE = (() => {
  let d = "";
  for (let i = 0; i <= 200; i++) {
    const p = PMIN * (1 / PMIN) ** (i / 200);
    d += `${i ? "L" : "M"}${lx(p).toFixed(1)},${ly(-Math.log(p)).toFixed(1)}`;
  }
  return d;
})();

export function SoftmaxDemo({ initialLogits = [2, 1, 0.1, -1] }: { initialLogits?: number[] }) {
  const [z, setZ] = useState<number[]>(() => CLASSES.map((_, i) => initialLogits[i] ?? 0));
  const [T, setT] = useState(1);
  const [trueIdx, setTrueIdx] = useState(0);

  const scaled = z.map((v) => v / T);
  const exps = scaled.map((v) => Math.exp(v));
  const sum = exps.reduce((a, b) => a + b, 0);
  const probs = softmax(z, T);
  const pTrue = probs[trueIdx];
  const loss = -Math.log(Math.max(pTrue, 1e-300));
  const best = probs.indexOf(Math.max(...probs));

  const setLogit = (i: number, v: number) => setZ((old) => old.map((x, k) => (k === i ? v : x)));
  const preset = (kind: "right" | "wrong" | "unsure") => {
    const wrong = (trueIdx + 1) % CLASSES.length;
    const others = [-1, -1.5, -2];
    let k = 0;
    setZ(
      CLASSES.map((_, i) => {
        if (kind === "unsure") return [0.3, 0.1, 0, -0.2][i];
        if (kind === "right") return i === trueIdx ? 4.5 : others[k++];
        return i === wrong ? 4.5 : i === trueIdx ? -2 : -0.5;
      }),
    );
  };

  const zT = (v: number) => (T === 1 ? `${v.toFixed(1)}` : `${v.toFixed(1)}/${T.toFixed(1)}`);
  const c = CLASSES[trueIdx];
  const formula =
    `p_{\\text{${c.label}}} = \\frac{e^{${zT(z[trueIdx])}}}{${z.map((v) => `e^{${zT(v)}}`).join(" + ")}}` +
    ` = \\frac{${texNum(exps[trueIdx])}}{${texNum(sum)}} = ${pTrue.toFixed(3)}`;

  const dotP = Math.max(pTrue, PMIN);
  const offChart = pTrue < PMIN;

  return (
    <DemoFrame
      title="Softmax and cross-entropy"
      subtitle="A classifier outputs one score (logit) per class. Softmax turns the scores into probabilities that add up to 1. Click a class to make it the true answer and watch the loss."
    >
      <div data-demo="softmax" className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          {CLASSES.map((k, i) => (
            <Slider
              key={k.label}
              label={
                <span>
                  {k.emoji} {k.label} logit z<sub>{i + 1}</sub>
                </span>
              }
              value={z[i]}
              min={-5}
              max={5}
              step={0.1}
              onChange={(v) => setLogit(i, v)}
              format={(v) => v.toFixed(1)}
            />
          ))}
          <div className="border-t border-border pt-3">
            <Slider label="Temperature T" value={T} min={0.1} max={5} step={0.1} onChange={setT} format={(v) => v.toFixed(1)} />
            <p className="mt-1 text-xs text-foreground/60">
              We divide every logit by T first. Low T makes the model confident: the biggest logit takes almost everything.
              High T makes the probabilities close to uniform (25% each).
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button onClick={() => preset("right")}>Make it confident and right</Button>
            <Button onClick={() => preset("wrong")}>Confident and wrong</Button>
            <Button onClick={() => preset("unsure")}>Unsure</Button>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs text-foreground/60">Probabilities (click a class to make it the true class)</p>
            <div className="space-y-1.5">
              {CLASSES.map((k, i) => (
                <button
                  key={k.label}
                  onClick={() => setTrueIdx(i)}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition ${
                    i === trueIdx ? "bg-soft-strong ring-2 ring-accent" : "hover:bg-soft"
                  }`}
                >
                  <span className="w-16 shrink-0 text-sm">
                    {k.emoji} {k.label}
                  </span>
                  <span className="relative h-6 flex-1 overflow-hidden rounded bg-inset">
                    <span
                      className="absolute inset-y-0 left-0 rounded transition-[width] duration-300 ease-out"
                      style={{ width: `${(probs[i] * 100).toFixed(2)}%`, background: k.color }}
                    />
                  </span>
                  <span className="w-14 shrink-0 text-right font-mono text-sm">{pct(probs[i])}%</span>
                  <span className="w-10 shrink-0 text-[10px] font-semibold uppercase text-accent">{i === trueIdx ? "true" : ""}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-foreground/70">
              Prediction: {CLASSES[best].emoji} {CLASSES[best].label}{" "}
              {best === trueIdx ? (
                <span className="text-emerald-300">(correct)</span>
              ) : (
                <span className="text-red-300">(wrong, the true class is {c.label})</span>
              )}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-lg bg-inset px-3 py-2">
              <span className="text-sm text-foreground/70">Cross-entropy loss</span>
              <Tex>{`-\\log(p_{\\text{${c.label}}}) =`}</Tex>
              <span className={`font-mono text-xl font-bold ${loss > 2 ? "text-red-300" : loss < 0.3 ? "text-emerald-300" : "text-accent-2"}`}>
                {loss < 100 ? loss.toFixed(3) : num(loss)}
              </span>
              <span className="text-xs text-foreground/60">
                {loss < 0.1 ? "confident and right: tiny loss" : loss > 3 ? "confident and wrong: huge loss" : "somewhere in between"}
              </span>
            </div>
            <svg viewBox={`0 0 ${LW} ${LH}`} className="w-full rounded-lg bg-inset text-foreground">
              {[0, 1, 2, 3, 4, 5].map((v) => (
                <g key={v}>
                  <line x1={PL.l} x2={LW - PL.r} y1={ly(v)} y2={ly(v)} stroke="currentColor" strokeOpacity={0.08} />
                  <text x={PL.l - 5} y={ly(v) + 3} textAnchor="end" fontSize={9} fill="currentColor" fillOpacity={0.6}>
                    {v}
                  </text>
                </g>
              ))}
              {[0, 0.25, 0.5, 0.75, 1].map((p) => (
                <text key={p} x={lx(p)} y={LH - PL.b + 12} textAnchor="middle" fontSize={9} fill="currentColor" fillOpacity={0.6}>
                  {p}
                </text>
              ))}
              <line x1={PL.l} x2={PL.l} y1={PL.t} y2={LH - PL.b} stroke="currentColor" strokeOpacity={0.4} />
              <line x1={PL.l} x2={LW - PL.r} y1={LH - PL.b} y2={LH - PL.b} stroke="currentColor" strokeOpacity={0.4} />
              <text x={(PL.l + LW - PL.r) / 2} y={LH - 4} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.7}>
                p of the true class
              </text>
              <text x={PL.l + 8} y={PL.t + 10} fontSize={10} fill="currentColor" fillOpacity={0.7}>
                loss = −log(p)
              </text>
              <path d={LOSS_CURVE} fill="none" stroke="#a78bfa" strokeWidth={2.5} />
              <line
                x1={lx(dotP)}
                x2={lx(dotP)}
                y1={ly(-Math.log(dotP))}
                y2={LH - PL.b}
                stroke={c.color}
                strokeDasharray="3 3"
                strokeOpacity={0.8}
              />
              <circle
                cx={lx(dotP)}
                cy={ly(-Math.log(dotP))}
                r={6}
                fill={c.color}
                stroke="currentColor"
                strokeWidth={1.5}
                className="transition-all duration-300"
              />
              {offChart && (
                <text x={lx(dotP) + 10} y={PL.t + 22} fontSize={10} fill="#f87171">
                  ↑ off the chart
                </text>
              )}
            </svg>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[auto_1fr]">
        <div className="overflow-x-auto rounded-lg bg-inset p-2">
          <table className="w-full font-mono text-sm">
            <thead>
              <tr className="text-xs text-foreground/60">
                <th className="px-2 py-1 text-left font-normal">class</th>
                <th className="px-2 py-1 text-right font-normal">logit z</th>
                {T !== 1 && <th className="px-2 py-1 text-right font-normal">z / T</th>}
                <th className="px-2 py-1 text-right font-normal">{T === 1 ? "e^z" : "e^(z/T)"}</th>
                <th className="px-2 py-1 text-right font-normal">probability</th>
              </tr>
            </thead>
            <tbody>
              {CLASSES.map((k, i) => (
                <tr key={k.label} className={i === trueIdx ? "bg-soft-strong" : ""}>
                  <td className="px-2 py-1 font-sans">
                    {k.emoji} {k.label}
                  </td>
                  <td className="px-2 py-1 text-right">{z[i].toFixed(1)}</td>
                  {T !== 1 && <td className="px-2 py-1 text-right">{scaled[i].toFixed(2)}</td>}
                  <td className="px-2 py-1 text-right">{num(exps[i])}</td>
                  <td className="px-2 py-1 text-right text-accent-2">{probs[i].toFixed(3)}</td>
                </tr>
              ))}
              <tr className="border-t border-border text-foreground/80">
                <td className="px-2 py-1 font-sans">sum</td>
                <td />
                {T !== 1 && <td />}
                <td className="px-2 py-1 text-right">{num(sum)}</td>
                <td className="px-2 py-1 text-right">1.000</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="min-w-0 space-y-2 rounded-lg bg-inset px-3 py-2">
          <Tex block>{"\\text{softmax}(z)_i = \\frac{e^{z_i/T}}{\\sum_j e^{z_j/T}}"}</Tex>
          <p className="text-sm text-foreground/70">
            Raise e to each logit (divided by T), then divide by the sum so the probabilities add up to 1. Bigger logits
            get a much bigger share because e grows fast.
          </p>
        </div>
      </div>
      <div className="mt-4 min-w-0 rounded-lg bg-inset px-3 py-1">
        <Tex block>{formula}</Tex>
      </div>
    </DemoFrame>
  );
}
