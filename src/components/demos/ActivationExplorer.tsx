"use client";

import { useState } from "react";
import { DemoFrame } from "./ui";
import { activations, type ActivationName } from "./activations";
import { Tex } from "../content/Tex";

const W = 520;
const H = 260;
const X = 5;
const Ylo = -1.5;
const Yhi = 3;

const sx = (x: number) => ((x + X) / (2 * X)) * W;
const sy = (y: number) => H - ((y - Ylo) / (Yhi - Ylo)) * H;

function path(f: (x: number) => number) {
  let d = "";
  for (let i = 0; i <= 200; i++) {
    const x = -X + (i / 200) * 2 * X;
    const y = Math.max(Ylo - 1, Math.min(Yhi + 1, f(x)));
    d += `${i ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`;
  }
  return d;
}

export function ActivationExplorer() {
  const [name, setName] = useState<ActivationName>("sigmoid");
  const [showGrad, setShowGrad] = useState(true);
  const [z, setZ] = useState<number | null>(null);
  const a = activations[name];

  return (
    <DemoFrame title="Activation functions and their slopes" subtitle="Hover over the plot to read the value and the derivative. A flat slope means a small gradient, so the neuron learns slowly there.">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {(Object.keys(activations) as ActivationName[]).map((k) => (
          <button
            key={k}
            onClick={() => setName(k)}
            className={`rounded-md px-3 py-1 text-sm ${name === k ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
          >
            {activations[k].label}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-sm text-foreground/70">
          <input type="checkbox" checked={showGrad} onChange={(e) => setShowGrad(e.target.checked)} />
          show derivative
        </label>
      </div>
      <div className="mb-3 text-center text-lg">
        <Tex>{a.tex}</Tex>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full rounded-lg bg-inset text-foreground"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setZ(((e.clientX - r.left) / r.width) * 2 * X - X);
        }}
        onMouseLeave={() => setZ(null)}
      >
        {[-4, -2, 0, 2, 4].map((t) => (
          <line key={t} x1={sx(t)} x2={sx(t)} y1={0} y2={H} stroke="currentColor" strokeOpacity={t === 0 ? 0.3 : 0.07} />
        ))}
        {[-1, 0, 1, 2].map((t) => (
          <line key={t} y1={sy(t)} y2={sy(t)} x1={0} x2={W} stroke="currentColor" strokeOpacity={t === 0 ? 0.3 : 0.07} />
        ))}
        {showGrad && <path d={path(a.grad)} fill="none" stroke="#f472b6" strokeWidth={2} strokeDasharray="5 4" />}
        <path d={path(a.fn)} fill="none" stroke="#22d3ee" strokeWidth={3} />
        {z !== null && (
          <g>
            <line x1={sx(z)} x2={sx(z)} y1={0} y2={H} stroke="currentColor" strokeOpacity={0.4} />
            <circle cx={sx(z)} cy={sy(a.fn(z))} r={5} fill="#22d3ee" />
            {showGrad && <circle cx={sx(z)} cy={sy(a.grad(z))} r={4} fill="#f472b6" />}
          </g>
        )}
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 font-mono text-sm">
        <span className="text-[#22d3ee] light:text-cyan-700">- {a.label}(z)</span>
        {showGrad && <span className="text-[#f472b6] light:text-pink-700">- - derivative</span>}
        {z !== null && (
          <span className="ml-auto text-foreground/80">
            z = {z.toFixed(2)} · f(z) = {a.fn(z).toFixed(3)} · f′(z) = {a.grad(z).toFixed(3)}
          </span>
        )}
      </div>
    </DemoFrame>
  );
}
