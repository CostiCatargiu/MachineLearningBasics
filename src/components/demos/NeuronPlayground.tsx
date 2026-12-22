"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DemoFrame, Slider, Button, seeded, gaussian } from "./ui";
import { activations, type ActivationName } from "./activations";
import { useTheme } from "@/lib/useTheme";

type Point = { x1: number; x2: number; label: 0 | 1 };

const RANGE = 3;
const SIZE = 320;

// Rounded so the server and the browser produce identical numbers (Math.log/cos can differ in the last digit).
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

function makeData(): Point[] {
  const rand = seeded(7);
  const pts: Point[] = [];
  for (let i = 0; i < 25; i++) {
    pts.push({ x1: r4(1.2 + gaussian(rand) * 0.7), x2: r4(1.0 + gaussian(rand) * 0.7), label: 1 });
    pts.push({ x1: r4(-1.1 + gaussian(rand) * 0.7), x2: r4(-1.2 + gaussian(rand) * 0.7), label: 0 });
  }
  return pts;
}

const toPx = (v: number) => ((v + RANGE) / (2 * RANGE)) * SIZE;
const DATA = makeData();

export function NeuronPlayground() {
  const [w1, setW1] = useState(0.5);
  const [w2, setW2] = useState(-1);
  const [b, setB] = useState(0);
  const [act, setAct] = useState<ActivationName>("sigmoid");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const light = useTheme() === "light";
  const data = DATA;
  const f = activations[act];

  // The neuron says "class 1" when its output is above the activation's midpoint.
  const threshold = f.threshold;
  const accuracy = useMemo(() => {
    const ok = data.filter((p) => (f.fn(w1 * p.x1 + w2 * p.x2 + b) > threshold ? 1 : 0) === p.label).length;
    return ok / data.length;
  }, [data, w1, w2, b, f, threshold]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const N = 80;
    const cell = SIZE / N;
    const [lo, hi] = f.range;
    ctx.clearRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const x1 = -RANGE + ((i + 0.5) / N) * 2 * RANGE;
        const x2 = RANGE - ((j + 0.5) / N) * 2 * RANGE;
        const y = f.fn(w1 * x1 + w2 * x2 + b);
        const t = Math.min(1, Math.max(0, (y - lo) / (hi - lo)));
        // purple (0) to cyan (1); light mode uses a deeper cyan so it shows on a white plot
        const c1 = light ? [6, 182, 212] : [34, 211, 238];
        const r = Math.round(124 + (c1[0] - 124) * t);
        const g = Math.round(92 + (c1[1] - 92) * t);
        const bl = Math.round(255 + (c1[2] - 255) * t);
        ctx.fillStyle = `rgba(${r},${g},${bl},${0.25 + 0.35 * Math.abs(t - 0.5) * 2})`;
        ctx.fillRect(i * cell, j * cell, cell + 0.5, cell + 0.5);
      }
    }
  }, [w1, w2, b, f, light]);

  // Boundary line w1*x1 + w2*x2 + b = 0, clipped to the visible square.
  const line = useMemo(() => {
    if (Math.abs(w2) > 1e-6) {
      const y = (x: number) => -(w1 * x + b) / w2;
      return { x1: -RANGE, y1: y(-RANGE), x2: RANGE, y2: y(RANGE) };
    }
    if (Math.abs(w1) > 1e-6) {
      const x = -b / w1;
      return { x1: x, y1: -RANGE, x2: x, y2: RANGE };
    }
    return null;
  }, [w1, w2, b]);

  const random = () => {
    setW1(+(Math.random() * 4 - 2).toFixed(2));
    setW2(+(Math.random() * 4 - 2).toFixed(2));
    setB(+(Math.random() * 2 - 1).toFixed(2));
  };

  return (
    <DemoFrame
      title="A single neuron as a classifier"
      subtitle="Each dot is a student: x₁ = hours studied, x₂ = hours slept (scaled). Cyan dots passed, purple ones did not. Move the weights until the line separates them."
    >
      <div className="grid items-start gap-6 md:grid-cols-[auto_1fr]">
        <div className="relative mx-auto" style={{ width: SIZE, height: SIZE }}>
          <canvas ref={canvasRef} width={SIZE} height={SIZE} className="absolute inset-0 rounded-lg" />
          <svg width={SIZE} height={SIZE} className="absolute inset-0">
            <line x1={0} y1={SIZE / 2} x2={SIZE} y2={SIZE / 2} stroke="black" strokeOpacity={0.25} />
            <line x1={SIZE / 2} y1={0} x2={SIZE / 2} y2={SIZE} stroke="black" strokeOpacity={0.25} />
            {line && (
              <line
                x1={toPx(line.x1)}
                y1={SIZE - toPx(line.y1)}
                x2={toPx(line.x2)}
                y2={SIZE - toPx(line.y2)}
                stroke="white"
                strokeWidth={2.5}
                strokeDasharray="6 4"
              />
            )}
            {data.map((p, i) => (
              <circle
                key={i}
                cx={toPx(p.x1)}
                cy={SIZE - toPx(p.x2)}
                r={5}
                fill={p.label ? "#22d3ee" : "#7c5cff"}
                stroke="white"
                strokeWidth={1.2}
              />
            ))}
            <text x={SIZE - 6} y={SIZE / 2 - 6} fill="black" fillOpacity={0.6} fontSize={11} textAnchor="end">
              x₁
            </text>
            <text x={SIZE / 2 + 6} y={14} fill="black" fillOpacity={0.6} fontSize={11}>
              x₂
            </text>
          </svg>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg bg-inset p-3 font-mono text-sm leading-7">
            <div>
              z = <span className="text-pink-300">{w1.toFixed(2)}</span>·x₁ +{" "}
              <span className="text-pink-300">{w2.toFixed(2)}</span>·x₂ +{" "}
              <span className="text-amber-300">{b.toFixed(2)}</span>
            </div>
            <div>
              ŷ = {f.label}(z)
            </div>
          </div>
          <Slider label="w₁ (weight of x₁)" value={w1} min={-3} max={3} onChange={setW1} />
          <Slider label="w₂ (weight of x₂)" value={w2} min={-3} max={3} onChange={setW2} />
          <Slider label="b (bias)" value={b} min={-3} max={3} onChange={setB} />
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(activations) as ActivationName[]).map((k) => (
              <button
                key={k}
                onClick={() => setAct(k)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  act === k ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"
                }`}
              >
                {activations[k].label}
              </button>
            ))}
            <span className="ml-auto" />
            <Button onClick={random}>🎲 Random</Button>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-sm">
              <span className="text-foreground/70">Accuracy</span>
              <span className={`font-mono ${accuracy === 1 ? "text-emerald-300" : "text-foreground"}`}>
                {(accuracy * 100).toFixed(0)}% {accuracy === 1 && "🎉"}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-soft-strong">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2 transition-all"
                style={{ width: `${accuracy * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
