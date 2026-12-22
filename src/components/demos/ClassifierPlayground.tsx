"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { DemoFrame, Slider } from "./ui";
import { DATASETS, makeDataset, type DatasetId, type Pt } from "./classic5/data";
import { accuracy, buildTree, countLeaves, forest, knn, svm, treePredict, treeSegments, type Predictor, type Segment } from "./classic5/models";
import { contourPath } from "./classic5/contour";
import { useHydrated } from "./classic5/useHydrated";
import { useTheme } from "@/lib/useTheme";

type ModelId = "knn" | "linsvm" | "rbfsvm" | "tree" | "forest";

const MODELS: { id: ModelId; name: string }[] = [
  { id: "knn", name: "k-NN" },
  { id: "linsvm", name: "Linear SVM" },
  { id: "rbfsvm", name: "RBF SVM" },
  { id: "tree", name: "Decision tree" },
  { id: "forest", name: "Random forest" },
];

const A = "#7c5cff"; // class A, label 0
const B = "#22d3ee"; // class B, label 1
const AMBER = "#fbbf24";
const RGB_A = [124, 92, 255];
const RGB_B = [34, 211, 238];
// Light mode: a deeper cyan, because the pale one barely tints a white plot.
const RGB_B_LIGHT = [6, 182, 212];

const N = 61; // grid vertices per side
const PLOT = 300; // SVG units
const sx = (x: number) => Number((((x + 1) / 2) * PLOT).toFixed(2));
const sy = (y: number) => Number((((1 - y) / 2) * PLOT).toFixed(2));
const gx = (c: number) => -1 + (2 * c) / (N - 1);
const gy = (r: number) => 1 - (2 * r) / (N - 1);

const SEEDS: Record<DatasetId, number> = { blobs: 3, moons: 5, circles: 8, xor: 13 };

type Trained = {
  predict: Predictor;
  svmScore?: (x: number, y: number) => number;
  support?: number[];
  segments?: Segment[];
  info: string;
  importance?: [number, number];
};

function train(model: ModelId, pts: Pt[], p: { k: number; C: number; gamma: number; depth: number; trees: number }): Trained {
  if (model === "knn") return { predict: knn(pts, p.k), info: `Each point takes the majority vote of its ${p.k} nearest training point${p.k > 1 ? "s" : ""}.` };
  if (model === "linsvm" || model === "rbfsvm") {
    const m = svm(pts, model === "linsvm" ? "linear" : "rbf", p.C, p.gamma);
    return {
      predict: m.predict,
      svmScore: m.score,
      support: m.support,
      info: `${m.support.length} of ${pts.length} points are support vectors (ringed). Only they decide where the boundary goes.`,
    };
  }
  if (model === "tree") {
    const t = buildTree(pts, p.depth);
    return {
      predict: (x, y) => treePredict(t, x, y),
      segments: treeSegments(t),
      info: `${countLeaves(t)} leaves. Every amber line is one question "is x (or y) below a threshold?".`,
    };
  }
  const f = forest(pts, p.trees, p.depth);
  return {
    predict: f.predict,
    importance: f.importance,
    info: `${p.trees} trees vote. Pale areas are close votes, strong colour means most trees agree.`,
  };
}

export function ClassifierPlayground() {
  const [dataset, setDataset] = useState<DatasetId>("moons");
  const [model, setModel] = useState<ModelId>("knn");
  const [k, setK] = useState(5);
  const [C, setC] = useState(1);
  const [gamma, setGamma] = useState(4);
  const [depth, setDepth] = useState(4);
  const [trees, setTrees] = useState(25);
  const [added, setAdded] = useState<Pt[]>([]);
  const [addLabel, setAddLabel] = useState<0 | 1>(0);
  const [showTest, setShowTest] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const light = useTheme() === "light";

  const base = useMemo(() => makeDataset(dataset, 80, SEEDS[dataset]), [dataset]);
  const test = useMemo(() => makeDataset(dataset, 160, SEEDS[dataset] + 100), [dataset]);
  const pts = useMemo(() => [...base, ...added], [base, added]);

  const hydrated = useHydrated();
  const trained = useMemo(() => (hydrated ? train(model, pts, { k, C, gamma, depth, trees }) : null), [hydrated, model, pts, k, C, gamma, depth, trees]);

  const grid = useMemo(() => {
    if (!trained) return null;
    const prob = new Float32Array(N * N);
    const score = trained.svmScore ? new Float32Array(N * N) : null;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const x = gx(c);
        const y = gy(r);
        prob[r * N + c] = trained.predict(x, y);
        if (score && trained.svmScore) score[r * N + c] = trained.svmScore(x, y);
      }
    }
    const toX = (c: number) => (c / (N - 1)) * PLOT;
    const toY = (r: number) => (r / (N - 1)) * PLOT;
    const boundary = score ? contourPath(score, N, N, 0, toX, toY) : contourPath(prob, N, N, 0.5, toX, toY);
    const margins = score ? contourPath(score, N, N, 1, toX, toY) + contourPath(score, N, N, -1, toX, toY) : "";
    return { prob, boundary, margins };
  }, [trained]);

  const trainAcc = useMemo(() => (trained ? accuracy(trained.predict, pts) : null), [trained, pts]);
  const testAcc = useMemo(() => (trained ? accuracy(trained.predict, test) : null), [trained, test]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || !grid) return;
    const rgbB = light ? RGB_B_LIGHT : RGB_B;
    const img = ctx.createImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      const p = grid.prob[i];
      const rgb = p > 0.5 ? rgbB : RGB_A;
      const sure = Math.abs(2 * p - 1);
      img.data[i * 4] = rgb[0];
      img.data[i * 4 + 1] = rgb[1];
      img.data[i * 4 + 2] = rgb[2];
      img.data[i * 4 + 3] = Math.round(255 * (0.12 + 0.38 * sure));
    }
    ctx.putImageData(img, 0, 0);
  }, [grid, light]);

  const onPlotClick = (e: MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 2 - 1;
    const y = 1 - ((e.clientY - box.top) / box.height) * 2;
    if (Math.abs(x) > 0.99 || Math.abs(y) > 0.99) return;
    setAdded((a) => [...a, { x, y, label: addLabel }]);
  };

  const pick = (on: boolean) => `rounded-md px-2.5 py-1 text-xs font-medium ${on ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`;
  const support = new Set(trained?.support ?? []);
  const pct = (v: number) => `${Math.round(v * 100)} %`;

  return (
    <DemoFrame
      title="Classifier playground"
      subtitle="Pick a dataset and a model. The background shows what the model predicts everywhere; click the plot to add training points of your own."
    >
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="min-w-0 space-y-4">
          <div>
            <div className="mb-1.5 text-sm text-foreground/80">Dataset</div>
            <div className="flex flex-wrap gap-1.5" data-testid="cp-datasets">
              {DATASETS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={pick(dataset === d.id)}
                  onClick={() => {
                    setDataset(d.id);
                    setAdded([]);
                  }}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1.5 text-sm text-foreground/80">Model</div>
            <div className="flex flex-wrap gap-1.5" data-testid="cp-models">
              {MODELS.map((m) => (
                <button key={m.id} type="button" className={pick(model === m.id)} onClick={() => setModel(m.id)}>
                  {m.name}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-3 rounded-lg bg-inset p-3">
            {model === "knn" && <Slider label="k, the number of neighbours" value={k} min={1} max={31} step={2} onChange={setK} format={(v) => String(v)} />}
            {(model === "linsvm" || model === "rbfsvm") && (
              <Slider label="C, the price of a point on the wrong side" value={Math.log10(C)} min={-2} max={3} step={0.25} onChange={(v) => setC(10 ** v)} format={(v) => String(Number((10 ** v).toPrecision(2)))} />
            )}
            {model === "rbfsvm" && (
              <Slider label="gamma, how local each point's influence is" value={Math.log10(gamma)} min={-0.5} max={2} step={0.25} onChange={(v) => setGamma(10 ** v)} format={(v) => String(Number((10 ** v).toPrecision(2)))} />
            )}
            {(model === "tree" || model === "forest") && <Slider label="Maximum depth" value={depth} min={1} max={10} step={1} onChange={setDepth} format={(v) => String(v)} />}
            {model === "forest" && <Slider label="Number of trees" value={trees} min={1} max={60} step={1} onChange={setTrees} format={(v) => String(v)} />}
            <p className="text-xs leading-relaxed text-foreground/70">{trained?.info ?? "Training..."}</p>
            {trained?.importance && (
              <div className="space-y-1 text-xs" data-testid="cp-importance">
                {trained.importance.map((v, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-24 shrink-0 text-foreground/70">importance of {i === 0 ? "x" : "y"}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-foreground/10">
                      <span className="block h-full rounded-full" style={{ width: pct(v), background: AMBER }} />
                    </span>
                    <span className="w-10 text-right font-mono text-foreground/80">{pct(v)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-foreground/70">A click adds</span>
            <button type="button" className={pick(addLabel === 0)} onClick={() => setAddLabel(0)}>
              <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full align-middle ring-1 ring-foreground/60" style={{ background: A }} />
              class A
            </button>
            <button type="button" className={pick(addLabel === 1)} onClick={() => setAddLabel(1)}>
              <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full align-middle ring-1 ring-foreground/60" style={{ background: B }} />
              class B
            </button>
            <button type="button" className={pick(false)} onClick={() => setAdded([])} disabled={added.length === 0}>
              Remove my {added.length} point{added.length === 1 ? "" : "s"}
            </button>
          </div>
          <label className="flex items-center gap-2 text-xs text-foreground/75">
            <input type="checkbox" checked={showTest} onChange={(e) => setShowTest(e.target.checked)} />
            Show the 160 test points (not used for training)
          </label>
        </div>

        <div className="min-w-0">
          <div className="relative mx-auto aspect-square w-full max-w-[420px] overflow-hidden rounded-lg bg-inset">
            <canvas ref={canvasRef} width={N} height={N} className="absolute inset-0 h-full w-full" />
            <svg viewBox={`0 0 ${PLOT} ${PLOT}`} className="absolute inset-0 h-full w-full cursor-crosshair text-foreground" onClick={onPlotClick} data-testid="cp-plot">
              {trained?.segments?.map((s, i) => (
                <line key={i} x1={sx(s.x1)} y1={sy(s.y1)} x2={sx(s.x2)} y2={sy(s.y2)} stroke={AMBER} strokeWidth={s.depth === 0 ? 2.2 : 1.4} strokeOpacity={Math.max(0.35, 0.95 - s.depth * 0.12)} />
              ))}
              {grid?.margins && <path d={grid.margins} fill="none" stroke="currentColor" strokeOpacity={0.55} strokeWidth={1.2} strokeDasharray="4 3" />}
              {grid && <path d={grid.boundary} fill="none" stroke="currentColor" strokeOpacity={0.85} strokeWidth={1.8} />}
              {showTest &&
                test.map((p, i) => <circle key={`t${i}`} cx={sx(p.x)} cy={sy(p.y)} r={2.6} fill="none" stroke={p.label ? B : A} strokeWidth={1.2} opacity={0.8} />)}
              {pts.map((p, i) => (
                <g key={i}>
                  {support.has(i) && <circle cx={sx(p.x)} cy={sy(p.y)} r={7.5} fill="none" stroke="currentColor" strokeWidth={1.4} />}
                  <circle cx={sx(p.x)} cy={sy(p.y)} r={i >= base.length ? 5 : 4} fill={p.label ? B : A} stroke="currentColor" strokeOpacity={i >= base.length ? 0.9 : 0.35} strokeWidth={i >= base.length ? 1.6 : 0.8} />
                </g>
              ))}
            </svg>
          </div>
          <div className="mx-auto mt-3 grid max-w-[420px] grid-cols-2 gap-2 text-center" data-testid="cp-stats">
            <div className="rounded-lg bg-inset p-2">
              <div className="text-[11px] text-foreground/60">training accuracy</div>
              <div className="font-mono text-lg text-accent-2">{trainAcc === null ? "..." : pct(trainAcc)}</div>
            </div>
            <div className="rounded-lg bg-inset p-2">
              <div className="text-[11px] text-foreground/60">test accuracy</div>
              <div className="font-mono text-lg text-accent-2">{testAcc === null ? "..." : pct(testAcc)}</div>
            </div>
          </div>
          <p className="mx-auto mt-2 max-w-[420px] text-center text-[11px] text-foreground/60">
            Solid line: the decision boundary.{" "}
            {grid?.margins ? "Dashed lines: the edges of the margin, where the SVM score is −1 or +1." : ""}
          </p>
        </div>
      </div>
    </DemoFrame>
  );
}
