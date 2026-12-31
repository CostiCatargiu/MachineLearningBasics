"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DATASETS, makeDataset } from "../../demos/classic5/data";
import type { DatasetId, Pt } from "../../demos/classic5/data";
import { accuracy, buildTree, forest, knn, svm, treePredict } from "../../demos/classic5/models";
import type { Predictor } from "../../demos/classic5/models";

const SIDE = 400;
const GRID = 80;

/** Logistic regression by gradient descent, on points between −1 and 1. */
function logistic(pts: Pt[]): Predictor {
  let w1 = 0;
  let w2 = 0;
  let b = 0;
  for (let t = 0; t < 600; t++) {
    let g1 = 0;
    let g2 = 0;
    let g0 = 0;
    for (const p of pts) {
      const e = 1 / (1 + Math.exp(-(w1 * p.x + w2 * p.y + b))) - p.label;
      g1 += e * p.x;
      g2 += e * p.y;
      g0 += e;
    }
    w1 -= (2 * g1) / pts.length;
    w2 -= (2 * g2) / pts.length;
    b -= (2 * g0) / pts.length;
  }
  return (x, y) => 1 / (1 + Math.exp(-(w1 * x + w2 * y + b)));
}

const MODELS: { id: string; name: string; how: string; best: string; weak: string; fit: (t: Pt[]) => Predictor }[] = [
  { id: "log", name: "Logistic regression", how: "One straight line, with probabilities.", best: "Fast, easy to explain; the first baseline.", weak: "Cannot bend.", fit: logistic },
  { id: "knn", name: "k-NN, k = 5", how: "The 5 nearest examples vote.", best: "Few features, no training.", weak: "Slow and unreliable with many features.", fit: (t) => knn(t, 5) },
  { id: "tree", name: "Decision tree, depth 4", how: "Yes/no questions, so boxes.", best: "Rules you can read.", weak: "Changes a lot with small changes in the data.", fit: (t) => { const n = buildTree(t, 4); return (x, y) => treePredict(n, x, y); } },
  { id: "forest", name: "Random forest, 40 trees", how: "Many trees vote, so the steps smooth out.", best: "Tables; good without tuning.", weak: "Larger and harder to explain.", fit: (t) => forest(t, 40, 6).predict },
  { id: "lin", name: "Linear SVM", how: "The straight line with the widest margin.", best: "Text and other wide data.", weak: "Cannot bend either.", fit: (t) => svm(t, "linear", 1, 1, 800).predict },
  { id: "rbf", name: "SVM with RBF kernel", how: "A smooth curve around the classes.", best: "Small data with curved borders.", weak: "Slow above some tens of thousands of rows.", fit: (t) => svm(t, "rbf", 3, 4).predict },
];

/** The square around all points, with a margin, so the picture is filled at every dataset. */
function frameOf(pts: Pt[]) {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const r = Math.max(Math.max(...xs) - cx, Math.max(...ys) - cy) * 1.08;
  return { cx, cy, r };
}

function Plot({ fit, train, test, label }: { fit: Predictor; train: Pt[]; test: Pt[]; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    const s = SIDE / GRID;
    const { cx, cy, r } = frameOf([...train, ...test]);
    c.clearRect(0, 0, SIDE, SIDE);
    for (let i = 0; i < GRID; i++)
      for (let j = 0; j < GRID; j++) {
        const p = fit(cx - r + ((i + 0.5) / GRID) * 2 * r, cy + r - ((j + 0.5) / GRID) * 2 * r);
        c.fillStyle = p > 0.5 ? `rgba(34,211,238,${0.16 + (p - 0.5) * 0.7})` : `rgba(244,114,182,${0.16 + (0.5 - p) * 0.7})`;
        c.fillRect(i * s, j * s, s, s);
      }
    const dot = (p: Pt, isTest: boolean) => {
      c.beginPath();
      c.arc(((p.x - cx + r) / (2 * r)) * SIDE, ((cy + r - p.y) / (2 * r)) * SIDE, isTest ? 8 : 5, 0, 7);
      c.fillStyle = p.label ? "#0891b2" : "#db2777";
      c.fill();
      if (isTest) {
        const ok = fit(p.x, p.y) > 0.5 === (p.label === 1);
        c.lineWidth = ok ? 2.5 : 5;
        c.strokeStyle = ok ? "#ffffff" : "#0b1020";
        c.stroke();
      }
    };
    train.forEach((p) => dot(p, false));
    test.forEach((p) => dot(p, true));
  }, [fit, train, test]);
  return <canvas ref={ref} width={SIDE} height={SIDE} role="img" aria-label={label} className="aspect-square w-full rounded-lg border border-border bg-white" />;
}

/** The same data given to six classifiers, with their borders and test accuracy side by side. */
export function CompareClassifiers() {
  const [set, setSet] = useState<DatasetId>("moons");
  const [n, setN] = useState(80);
  const [seed, setSeed] = useState(4);
  const { train, test, fits } = useMemo(() => {
    const all = makeDataset(set, n + 60, seed);
    const train = all.slice(0, n);
    const test = all.slice(n);
    const fits = MODELS.map((m) => {
      const fit = m.fit(train);
      return { ...m, fit, tr: accuracy(fit, train), te: accuracy(fit, test) };
    });
    return { train, test, fits };
  }, [set, n, seed]);
  const best = Math.max(...fits.map((f) => f.te));
  const chip = (on: boolean) => `rounded-lg border px-2.5 py-1 text-sm font-medium transition ${on ? "border-accent bg-accent text-white" : "border-border bg-soft hover:bg-soft-strong"}`;
  const advice: Record<DatasetId, string> = {
    blobs: "Two clouds side by side: a straight line is enough, and the simple models are as good as the complex ones. Start simple.",
    moons: "The classes bend around each other. k-NN and the RBF kernel follow the bend; the straight lines stop near 85%, and a small tree does little better.",
    circles: "One class surrounds the other. No straight line can work, so the linear models stay close to guessing.",
    xor: "Opposite corners belong together. Linear models fail, and trees need several questions to cut out the corners.",
  };
  return (
    <div data-compare>
      <h2 className="text-2xl leading-tight font-bold tracking-tight">Six classifiers, one dataset</h2>
      <p className="mt-0.5 text-base text-foreground/80">Every model gets the same training points. The colour shows what it would answer at each place, and the score is measured on 60 points it never saw.</p>
      <div className="mt-3 flex flex-wrap items-end gap-x-5 gap-y-2 rounded-xl border border-border bg-panel/80 px-3 py-2.5">
        <div role="group" aria-label="Data">
          <span className="mb-1 block text-xs font-medium text-foreground/70">Data</span>
          <div className="flex flex-wrap gap-1">
            {DATASETS.map((d) => (
              <button key={d.id} type="button" aria-pressed={set === d.id} className={chip(set === d.id)} onClick={() => setSet(d.id)} data-set={d.id}>
                {d.name}
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-label="Training points">
          <span className="mb-1 block text-xs font-medium text-foreground/70">Training points</span>
          <div className="flex gap-1">
            {[20, 80, 200].map((v) => (
              <button key={v} type="button" aria-pressed={n === v} className={chip(n === v)} onClick={() => setN(v)}>
                {v}
              </button>
            ))}
          </div>
        </div>
        <button type="button" className={chip(false)} onClick={() => setSeed((s) => s + 1)}>
          🎲 New sample
        </button>
        <p className="min-w-0 flex-1 basis-72 text-sm text-foreground/85" aria-live="polite">
          {advice[set]}
        </p>
      </div>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {fits.map((f) => (
          <li key={f.id} className={`flex min-w-0 gap-3 rounded-xl border p-3 ${f.te === best ? "border-emerald-400/60 bg-emerald-400/5" : "border-border bg-panel/80"}`}>
            <div className="w-44 shrink-0">
              <Plot fit={f.fit} train={train} test={test} label={`Regions of ${f.name}, ${Math.round(f.te * 100)}% correct on the test points`} />
            </div>
            <div className="min-w-0 text-sm">
              <h3 className="text-base leading-tight font-semibold">{f.name}</h3>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
                <b className="text-xl tabular-nums">{Math.round(f.te * 100)}%</b> test
                <span className="text-foreground/65 tabular-nums">{Math.round(f.tr * 100)}% train</span>
              </p>
              <p className="mt-1 text-foreground/80">{f.how}</p>
              <p className="mt-1">
                <b className="text-emerald-300">Good for:</b> {f.best}
              </p>
              <p>
                <b className="text-red-300">Weak:</b> {f.weak}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-foreground/75">
        Small dots are training points. Larger dots are test points, with a white ring when the model is right and a thick dark ring when it is wrong. A large gap between train and test accuracy means overfitting: try 20 training points.
      </p>
    </div>
  );
}
