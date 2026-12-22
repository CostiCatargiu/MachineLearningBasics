"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import { createNet, evaluate, predict, trainEpoch, type HiddenAct, type Net, type Point } from "./network/mlp";
import { DATASETS, RANGE, makeDataset, type DatasetName } from "./network/datasets";
import { useTheme } from "@/lib/useTheme";

const LRS = [0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1];
const ACTS: Record<HiddenAct, string> = { tanh: "tanh", relu: "ReLU", sigmoid: "sigmoid" };
const PLOT = 300;
const GRID = 60;
const EPOCHS_PER_FRAME = 3;
const DRAW_EVERY_MS = 66;
const MAX_HISTORY = 240;

type Sim = {
  key: string;
  net: Net;
  data: Point[];
  epoch: number;
  loss: number;
  acc: number;
  history: number[];
  every: number;
};

type View = {
  epoch: number;
  loss: number;
  acc: number;
  weights: number[][];
  history: number[];
};

function buildSim(key: string, data: Point[], hidden: number[], act: HiddenAct, version: number): Sim {
  const net = createNet(hidden, act, 1 + version * 7919);
  const { loss, acc } = evaluate(net, data);
  return { key, net, data, epoch: 0, loss, acc, history: [loss], every: 1 };
}

function runEpoch(sim: Sim, lr: number) {
  trainEpoch(sim.net, sim.data, lr);
  sim.epoch++;
  const { loss, acc } = evaluate(sim.net, sim.data);
  sim.loss = loss;
  sim.acc = acc;
  if (sim.epoch % sim.every === 0) {
    sim.history.push(loss);
    // Keep the sparkline short: when it gets long, drop every other point and record half as often.
    if (sim.history.length > MAX_HISTORY) {
      sim.history = sim.history.filter((_, i) => i % 2 === 0);
      sim.every *= 2;
    }
  }
}

function snapshot(sim: Sim): View {
  return {
    epoch: sim.epoch,
    loss: sim.loss,
    acc: sim.acc,
    weights: sim.net.W.map((w) => Array.from(w)),
    history: sim.history.slice(),
  };
}

function drawHeatmap(canvas: HTMLCanvasElement | null, net: Net, light: boolean) {
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;
  // Light mode uses a deeper cyan, because the pale one barely tints a white plot.
  const c1 = light ? [6, 182, 212] : [34, 211, 238];
  const img = ctx.createImageData(GRID, GRID);
  for (let j = 0; j < GRID; j++) {
    const x2 = RANGE - ((j + 0.5) / GRID) * 2 * RANGE;
    for (let i = 0; i < GRID; i++) {
      const x1 = -RANGE + ((i + 0.5) / GRID) * 2 * RANGE;
      const y = predict(net, x1, x2);
      const t = Number.isFinite(y) ? y : 0.5;
      const k = (j * GRID + i) * 4;
      // purple (class 0) to cyan (class 1), stronger color where the network is more certain
      img.data[k] = Math.round(124 + (c1[0] - 124) * t);
      img.data[k + 1] = Math.round(92 + (c1[1] - 92) * t);
      img.data[k + 2] = Math.round(255 + (c1[2] - 255) * t);
      img.data[k + 3] = Math.round(255 * (0.18 + 0.5 * Math.abs(t - 0.5) * 2));
    }
  }
  ctx.putImageData(img, 0, 0);
}

const toPx = (v: number) => ((v + RANGE) / (2 * RANGE)) * PLOT;

function SmallButton({ children, onClick, disabled, label }: { children: string; onClick: () => void; disabled?: boolean; label: string }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="h-6 w-6 rounded-md border border-border bg-soft text-sm leading-none text-foreground/80 hover:bg-soft-strong disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function hint(
  dataset: DatasetName,
  hidden: number[],
  lr: number,
  view: View,
  diverged: boolean,
): string {
  if (diverged) return "The loss blew up: the learning rate is too large. Pick a smaller one and press Reset.";
  if (hidden.length === 0)
    return dataset === "blobs"
      ? "No hidden layer: the network draws one straight line, which is enough for two blobs."
      : "A network with no hidden layer can only draw a straight line. Add a hidden layer to bend it.";
  if (view.epoch > 20 && view.acc >= 0.98) return "Solved: the network puts almost every point on the right side.";
  if (dataset === "spiral" && (hidden.length < 2 || Math.min(...hidden) < 5))
    return "Spirals are hard. Try 2 or 3 hidden layers with 6 to 8 neurons each.";
  if (dataset === "xor" && hidden.length === 1 && hidden[0] === 1)
    return "One hidden neuron still draws a single line. XOR needs at least 2.";
  if (lr <= 0.003) return "A tiny learning rate makes training slow. Try 0.03 or 0.1.";
  if (view.epoch === 0) return "Press Play to start training, or Step to train one epoch at a time.";
  if (lr >= 1 && view.epoch > 50 && view.acc < 0.9) return "A large learning rate can make the loss jump around. Try 0.1.";
  return "Watch the loss go down while the background colors bend around the points.";
}

export function NetworkPlayground() {
  const [dataset, setDataset] = useState<DatasetName>("circle");
  const [noise, setNoise] = useState(0.1);
  const [hidden, setHidden] = useState<number[]>([4]);
  const [act, setAct] = useState<HiddenAct>("tanh");
  const [lrIdx, setLrIdx] = useState(4);
  const [playing, setPlaying] = useState(false);
  const [version, setVersion] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<Sim | null>(null);
  const light = useTheme() === "light";

  const lr = LRS[lrIdx];
  const data = useMemo(() => makeDataset(dataset, noise), [dataset, noise]);
  const key = `${dataset}|${noise}|${hidden.join(",")}|${act}|${version}`;

  // The first view is computed during render (deterministic seed) so the server shows the same network.
  const [view, setView] = useState<View>(() => snapshot(buildSim("", makeDataset("circle", 0.1), [4], "tanh", 0)));
  const diverged = !Number.isFinite(view.loss);

  useEffect(() => {
    let raf = 0;
    let lastDraw = -Infinity;
    const frame = (t: number) => {
      let sim = simRef.current;
      if (!sim || sim.key !== key) {
        sim = buildSim(key, data, hidden, act, version);
        simRef.current = sim;
      }
      let stop = false;
      if (playing) {
        for (let k = 0; k < EPOCHS_PER_FRAME; k++) {
          runEpoch(sim, lr);
          if (!Number.isFinite(sim.loss)) {
            stop = true;
            break;
          }
        }
      }
      if (!playing || stop || t - lastDraw >= DRAW_EVERY_MS) {
        drawHeatmap(canvasRef.current, sim.net, light);
        setView(snapshot(sim));
        lastDraw = t;
      }
      if (stop) setPlaying(false);
      else if (playing) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [key, data, hidden, act, version, playing, lr, light]);

  const step = () => {
    const sim = simRef.current;
    if (!sim || sim.key !== key) return;
    runEpoch(sim, lr);
    drawHeatmap(canvasRef.current, sim.net, light);
    setView(snapshot(sim));
  };

  const reset = () => {
    setPlaying(false);
    setVersion((v) => v + 1);
  };

  const setLayer = (l: number, n: number) => setHidden(hidden.map((v, i) => (i === l ? n : v)));

  // Network diagram geometry
  const sizes = [2, ...hidden, 1];
  const NW = 520;
  const NH = 230;
  const cols = sizes.length;
  const colX = (l: number) => ((l + 0.5) / cols) * NW;
  const nodeY = (l: number, k: number) => {
    const n = sizes[l];
    const gap = Math.min(30, (NH - 30) / Math.max(n - 1, 1));
    return NH / 2 + (k - (n - 1) / 2) * gap;
  };
  // Weights shown are from the last snapshot; while the architecture changes they may not match yet.
  const shapesMatch =
    view.weights.length === sizes.length - 1 && view.weights.every((w, l) => w.length === sizes[l] * sizes[l + 1]);

  const hist = view.history;
  const histMax = Math.max(...hist.filter(Number.isFinite), 0.1);
  const spark = hist
    .map((v, i) => {
      const x = hist.length > 1 ? (i / (hist.length - 1)) * 200 : 0;
      const y = 46 - (Math.min(Number.isFinite(v) ? v : histMax, histMax) / histMax) * 42;
      return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join("");

  return (
    <DemoFrame
      title="Train a small neural network"
      subtitle="Each dot is a point with two features, x₁ and x₂. The network learns to color the plane: cyan for one class, purple for the other. Change the data and the network, then press Play."
    >
      <div className="grid items-start gap-6 md:grid-cols-[300px_1fr]">
        <div className="space-y-3">
          <div className="grid grid-cols-4 gap-1.5">
            {(Object.keys(DATASETS) as DatasetName[]).map((k) => (
              <button
                key={k}
                onClick={() => setDataset(k)}
                className={`rounded-md px-2 py-1 text-xs font-medium ${
                  dataset === k ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"
                }`}
              >
                {DATASETS[k]}
              </button>
            ))}
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-[300px] overflow-hidden rounded-lg bg-inset">
            <canvas ref={canvasRef} width={GRID} height={GRID} className="absolute inset-0 h-full w-full" />
            <svg viewBox={`0 0 ${PLOT} ${PLOT}`} className="absolute inset-0 h-full w-full text-foreground">
              <line x1={0} y1={PLOT / 2} x2={PLOT} y2={PLOT / 2} stroke="currentColor" strokeOpacity={0.2} />
              <line x1={PLOT / 2} y1={0} x2={PLOT / 2} y2={PLOT} stroke="currentColor" strokeOpacity={0.2} />
              {data.map((p, i) => (
                <circle
                  key={i}
                  cx={toPx(p.x1)}
                  cy={PLOT - toPx(p.x2)}
                  r={3.6}
                  fill={p.label ? "#22d3ee" : "#7c5cff"}
                  stroke="white"
                  strokeWidth={1}
                />
              ))}
              <text x={PLOT - 6} y={PLOT / 2 - 6} fill="currentColor" fillOpacity={0.6} fontSize={11} textAnchor="end">
                x₁
              </text>
              <text x={PLOT / 2 + 6} y={14} fill="currentColor" fillOpacity={0.6} fontSize={11}>
                x₂
              </text>
            </svg>
          </div>
          <Slider label="Noise" value={noise} min={0} max={0.5} step={0.05} onChange={setNoise} />
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button primary onClick={() => setPlaying(!playing)} disabled={diverged}>
              {playing ? "❚❚ Pause" : "▶ Play"}
            </Button>
            <Button onClick={step} disabled={playing || diverged}>
              Step
            </Button>
            <Button onClick={reset}>Reset</Button>
            <span className="ml-auto flex items-center gap-2 text-sm text-foreground/70">
              Hidden layers
              <SmallButton label="Remove a hidden layer" onClick={() => setHidden(hidden.slice(0, -1))} disabled={hidden.length === 0}>
                −
              </SmallButton>
              <span className="w-3 text-center font-mono text-accent-2">{hidden.length}</span>
              <SmallButton label="Add a hidden layer" onClick={() => setHidden([...hidden, 4])} disabled={hidden.length >= 3}>
                +
              </SmallButton>
            </span>
          </div>

          <div className="rounded-lg bg-inset p-2">
            <div className="grid min-h-12 text-center text-[11px] text-foreground/60" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
              <div className="self-end">Input</div>
              {hidden.map((n, l) => (
                <div key={l} className="flex flex-col items-center gap-1">
                  <div className="flex items-center gap-1">
                    <SmallButton label={`Fewer neurons in layer ${l + 1}`} onClick={() => setLayer(l, n - 1)} disabled={n <= 1}>
                      −
                    </SmallButton>
                    <SmallButton label={`More neurons in layer ${l + 1}`} onClick={() => setLayer(l, n + 1)} disabled={n >= 8}>
                      +
                    </SmallButton>
                  </div>
                  <span>
                    {n} neuron{n === 1 ? "" : "s"}
                  </span>
                </div>
              ))}
              <div className="self-end">Output</div>
            </div>
            <svg viewBox={`0 0 ${NW} ${NH}`} className="w-full text-foreground">
              {shapesMatch &&
                view.weights.map((w, l) =>
                  Array.from({ length: sizes[l + 1] }, (_, j) =>
                    Array.from({ length: sizes[l] }, (_, i) => {
                      const v = w[j * sizes[l] + i];
                      const ok = Number.isFinite(v);
                      return (
                        <line
                          key={`${l}-${j}-${i}`}
                          x1={colX(l)}
                          y1={nodeY(l, i)}
                          x2={colX(l + 1)}
                          y2={nodeY(l + 1, j)}
                          stroke={!ok ? "#f87171" : v >= 0 ? "#22d3ee" : "#f472b6"}
                          strokeWidth={ok ? Math.min(6, 0.4 + Math.abs(v) * 1.6) : 1}
                          strokeOpacity={ok ? Math.min(0.9, 0.3 + Math.abs(v) * 0.4) : 0.5}
                        />
                      );
                    }),
                  ),
                )}
              {sizes.map((n, l) =>
                Array.from({ length: n }, (_, k) => (
                  <circle
                    key={`n${l}-${k}`}
                    cx={colX(l)}
                    cy={nodeY(l, k)}
                    r={l === 0 || l === cols - 1 ? 11 : 9}
                    className="fill-panel"
                    stroke={l === cols - 1 ? "#22d3ee" : "currentColor"}
                    strokeOpacity={l === cols - 1 ? 1 : 0.5}
                    strokeWidth={1.5}
                  />
                )),
              )}
              <text x={colX(0) - 18} y={nodeY(0, 0) + 4} fill="currentColor" fillOpacity={0.7} fontSize={13} textAnchor="end">
                x₁
              </text>
              <text x={colX(0) - 18} y={nodeY(0, 1) + 4} fill="currentColor" fillOpacity={0.7} fontSize={13} textAnchor="end">
                x₂
              </text>
              <text x={colX(cols - 1) + 18} y={NH / 2 + 4} fill="currentColor" fillOpacity={0.7} fontSize={13}>
                ŷ
              </text>
            </svg>
            <div className="flex justify-center gap-4 text-[11px] text-foreground/60">
              <span>
                <span className="mr-1 inline-block h-0.5 w-4 bg-[#22d3ee] align-middle" />
                positive weight
              </span>
              <span>
                <span className="mr-1 inline-block h-0.5 w-4 bg-[#f472b6] align-middle" />
                negative weight
              </span>
              <span>thicker = larger</span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <div>
                <div className="mb-1 text-sm text-foreground/80">Hidden activation</div>
                <div className="flex gap-1.5">
                  {(Object.keys(ACTS) as HiddenAct[]).map((k) => (
                    <button
                      key={k}
                      onClick={() => setAct(k)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                        act === k ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"
                      }`}
                    >
                      {ACTS[k]}
                    </button>
                  ))}
                </div>
              </div>
              <Slider
                label="Learning rate η"
                value={lrIdx}
                min={0}
                max={LRS.length - 1}
                step={1}
                onChange={(v) => setLrIdx(Math.round(v))}
                format={(v) => String(LRS[Math.round(v)])}
              />
            </div>
            <div className="rounded-lg bg-inset p-3">
              <div className="grid grid-cols-3 gap-2 font-mono text-sm">
                <div>
                  <div className="text-[11px] text-foreground/60">epoch</div>
                  <div>{view.epoch}</div>
                </div>
                <div>
                  <div className="text-[11px] text-foreground/60">loss</div>
                  <div className="text-pink-300">{diverged ? "∞" : view.loss.toFixed(3)}</div>
                </div>
                <div>
                  <div className="text-[11px] text-foreground/60">accuracy</div>
                  <div className={view.acc >= 0.98 ? "text-emerald-300" : ""}>{(view.acc * 100).toFixed(0)}%</div>
                </div>
              </div>
              <svg viewBox="0 0 200 48" className="mt-2 h-12 w-full text-foreground" preserveAspectRatio="none">
                <line x1={0} y1={46} x2={200} y2={46} stroke="currentColor" strokeOpacity={0.2} />
                <path d={spark} fill="none" stroke="#f472b6" strokeWidth={1.8} vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="text-[11px] text-foreground/50">training loss over time</div>
            </div>
          </div>

          <p className="rounded-lg border border-border bg-soft px-3 py-2 text-sm text-foreground/80">
            {hint(dataset, hidden, lr, view, diverged)}
          </p>
        </div>
      </div>
    </DemoFrame>
  );
}
