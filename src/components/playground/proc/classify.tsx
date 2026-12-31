"use client";

import { AMBER, CYAN, GREEN, PINK, T, VIOLET, svgPoint } from "./kit";
import { ask, define, f2, f3, num, short } from "./types";
import type { Frame } from "./types";

type P2 = { x: number; y: number; c: 0 | 1 };
const COL = [PINK, CYAN];

// ---------- k nearest neighbours ----------
const FRUIT: P2[] = [
  { x: 1.5, y: 2, c: 0 }, { x: 2.5, y: 3.5, c: 0 }, { x: 3, y: 1.5, c: 0 }, { x: 4, y: 3, c: 0 }, { x: 5.4, y: 4.6, c: 0 },
  { x: 5, y: 6.5, c: 1 }, { x: 6.5, y: 5.5, c: 1 }, { x: 7, y: 7.5, c: 1 }, { x: 8.2, y: 6, c: 1 }, { x: 8.5, y: 8.5, c: 1 },
];
const KIND = ["lemon", "apple"];
type KnnS = { q: [number, number]; d: (number | null)[]; near: number[]; vote?: number; i: number };
export const knn = define<KnnS>({
  id: "knn",
  input: "Labelled points and a new one",
  output: "A class",
  use: "A first baseline, “more like this” search, and finding the closest vectors in an embedding database.",
  remember: ["There is no training: all the work happens at prediction time.", "Small k follows every point, noise included; large k smooths the border.", "Scale the features first, or the one with the largest numbers decides alone."],
  bug: "Mixing units: a feature in metres and one in millimetres give distances that see only the millimetres.",
  defaults: { k: 3, x: 5.2, y: 5.4 },
  live: true,
  thumb: 1,
  controls: [
    { kind: "choice", id: "k", label: "k", options: [[1, "1"], [3, "3"], [5, "5"], [9, "9"]] },
    { kind: "range", id: "x", label: "New fruit: width", min: 0.4, max: 9.6, step: 0.2 },
    { kind: "range", id: "y", label: "New fruit: height", min: 0.4, max: 9.6, step: 0.2 },
  ],
  tries: [
    { label: "One neighbour decides", set: { k: 1, x: 5.2, y: 5.2 }, look: "The single closest point is a lemon that lies on the apples' side, so k = 1 says lemon." },
    { label: "Three neighbours overrule it", set: { k: 3, x: 5.2, y: 5.2 }, look: "The same point, but two of the three neighbours are apples. k = 3 says apple." },
    { label: "Too many neighbours", set: { k: 9, x: 2, y: 2 }, look: "Deep in lemon land the vote is only 5 to 4. With k close to the size of the data, the place hardly matters any more." },
  ],
  code: (p) => `import numpy as np

X = np.array([${FRUIT.slice(0, 5).map((q) => `[${q.x}, ${q.y}]`).join(", ")},
              ${FRUIT.slice(5).map((q) => `[${q.x}, ${q.y}]`).join(", ")}])
y = np.array([${FRUIT.map((q) => q.c).join(", ")}])  # 0 lemon, 1 apple
new, k = np.array([${p.x}, ${p.y}]), ${p.k}

dist = np.sqrt(((X - new) ** 2).sum(axis=1))  #@dist
near = np.argsort(dist)[:k]  #@sort
votes = np.bincount(y[near], minlength=2)  #@vote
print(["lemon", "apple"][votes.argmax()], votes)  #@out`,
  check: "np.concatenate([dist, near, votes])",
  run: (p) => {
    const q: [number, number] = [num(p, "x"), num(p, "y")];
    const k = num(p, "k");
    const all = FRUIT.map((t) => Math.hypot(t.x - q[0], t.y - q[1]));
    let d: (number | null)[] = all.map(() => null);
    const frames: Frame<KnnS>[] = [];
    [0, 4].forEach((from, part) => {
      d = d.map((v, i) => (i >= from && i <= (part ? 9 : 4) ? all[i] : v));
      frames.push({ at: "dist", note: part ? "…and to the apples. All ten distances are known." : `Measure the straight-line distance from the new fruit to every known one. First the lemons: ${all.slice(0, 5).map((v) => short(v, 1)).join(", ")}…`, vars: [["dist", `[${d.map((v) => (v === null ? "·" : short(v, 1))).join(" ")}]`]], s: { q, d, near: [], i: part ? 1 : 0 } });
    });
    const near = all.map((_, i) => i).sort((a, b) => all[a] - all[b]).slice(0, k);
    frames.push({ at: "sort", note: `Sort the distances and keep the **${k} smallest**. The circle reaches exactly to the last of them.`, vars: [["near", `[${near.join(" ")}]`]], s: { q, d, near, i: -1 } });
    const votes = [near.filter((i) => !FRUIT[i].c).length, near.filter((i) => FRUIT[i].c).length];
    const win = votes[1] > votes[0] ? 1 : 0;
    frames.push({ at: "vote", note: `Count the labels inside the circle: **${votes[0]} lemon${votes[0] === 1 ? "" : "s"}** and **${votes[1]} apple${votes[1] === 1 ? "" : "s"}**.`, vars: [["votes", `[${votes.join(" ")}]`]], s: { q, d, near, i: -1 } });
    frames.push({ at: "out", note: `The majority wins: **${KIND[win]}**. Click the picture to move the new fruit.`, vars: [["class", KIND[win]]], s: { q, d, near, vote: win, i: -1 }, ask: ask(`${votes[0]} lemons and ${votes[1]} apples are inside the circle. What is the new fruit?`, KIND[win], KIND) });
    return { frames, result: [...all, ...near, ...votes] };
  },
  View: ({ s, set }) => {
    const X = (v: number) => 20 + v * 40;
    const Y = (v: number) => 290 - v * 27.5;
    const r = s.near.length ? (s.d[s.near[s.near.length - 1]] ?? 0) : 0;
    return (
      <svg
        viewBox="0 0 650 306"
        className={`h-auto w-full ${set ? "cursor-crosshair" : ""}`}
        onPointerDown={
          set &&
          ((e) => {
            const m = svgPoint(e);
            if (m.x > 420) return;
            const cl = (v: number) => Math.round(Math.max(0.4, Math.min(9.6, v)) * 5) / 5;
            set({ x: cl((m.x - 20) / 40), y: cl((290 - m.y) / 27.5) });
          })
        }
      >
        <rect x={20} y={15} width={400} height={275} rx={8} fill="currentColor" fillOpacity={0.03} stroke="currentColor" strokeOpacity={0.25} />
        {r > 0 && <ellipse cx={X(s.q[0])} cy={Y(s.q[1])} rx={r * 40 + 4} ry={r * 27.5 + 4} fill={AMBER} fillOpacity={0.12} stroke={AMBER} strokeWidth={2} strokeDasharray="6 5" clipPath="url(#knnclip)" />}
        <clipPath id="knnclip">
          <rect x={20} y={15} width={400} height={275} />
        </clipPath>
        {FRUIT.map((t, i) => (s.d[i] !== null && (s.near.length === 0 || s.near.includes(i)) ? <line key={i} x1={X(s.q[0])} y1={Y(s.q[1])} x2={X(t.x)} y2={Y(t.y)} stroke={COL[t.c]} strokeWidth={s.near.length ? 3 : 1.5} strokeOpacity={0.7} /> : null))}
        {FRUIT.map((t, i) => (
          <circle key={i} cx={X(t.x)} cy={Y(t.y)} r={10} fill={COL[t.c]} fillOpacity={s.near.length && !s.near.includes(i) ? 0.35 : 0.95} />
        ))}
        <circle cx={X(s.q[0])} cy={Y(s.q[1])} r={12} fill={s.vote === undefined ? AMBER : COL[s.vote]} stroke="currentColor" strokeWidth={3} />
        <text x={X(s.q[0])} y={Y(s.q[1]) + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill="#0b1020">
          {s.vote === undefined ? "?" : ""}
        </text>
        <circle cx={446} cy={34} r={8} fill={PINK} />
        <T x={462} y={39}>lemon</T>
        <circle cx={526} cy={34} r={8} fill={CYAN} />
        <T x={542} y={39}>apple</T>
        {FRUIT.map((_, i) => i)
          .sort((a, b) => (s.near.length ? (s.d[a] ?? 99) - (s.d[b] ?? 99) : a - b))
          .map((i, row) => (
            <g key={i} opacity={s.near.length && !s.near.includes(i) ? 0.3 : 1}>
              <rect x={440} y={54 + row * 24} width={(s.d[i] ?? 0) * 13} height={18} rx={4} fill={COL[FRUIT[i].c]} fillOpacity={0.5} />
              <T x={446 + (s.d[i] ?? 0) * 13} y={68 + row * 24} size={13}>
                {s.d[i] === null ? "" : short(s.d[i]!, 1)}
              </T>
            </g>
          ))}
      </svg>
    );
  },
});

// ---------- shared 2D data for the linear classifiers ----------
const CLEAN: P2[] = [
  { x: -2, y: -1, c: 0 }, { x: -1.5, y: 0.5, c: 0 }, { x: -1, y: -1.5, c: 0 }, { x: -0.5, y: -0.5, c: 0 }, { x: -2.2, y: 1.2, c: 0 }, { x: 0, y: -2, c: 0 },
  { x: 2, y: 1, c: 1 }, { x: 1.5, y: -0.4, c: 1 }, { x: 1, y: 1.6, c: 1 }, { x: 0.6, y: 0.8, c: 1 }, { x: 2.3, y: -1, c: 1 }, { x: 0, y: 2.1, c: 1 },
];
const OUTLIER: P2[] = CLEAN.map((q, i) => (i === 9 ? { x: -1.2, y: -0.6, c: 1 } : q));
const dataOf = (p: { data?: number | string }) => (p.data === "outlier" ? OUTLIER : CLEAN);
const pyData = (d: P2[]) => `X = np.array([${d.slice(0, 4).map((q) => `[${q.x}, ${q.y}]`).join(", ")},
              ${d.slice(4, 8).map((q) => `[${q.x}, ${q.y}]`).join(", ")},
              ${d.slice(8).map((q) => `[${q.x}, ${q.y}]`).join(", ")}])`;
const PX = (v: number) => 200 + v * 62;
const PY = (v: number) => 150 - v * 48;

/** The line w1 x + w2 y + b = level, cut to the plot. */
function Line({ w, b, level = 0, color, dash, width = 3 }: { w: [number, number]; b: number; level?: number; color: string; dash?: boolean; width?: number }) {
  const n = Math.hypot(...w);
  if (n < 1e-6) return null;
  const px = (w[0] * (level - b)) / (n * n);
  const py = (w[1] * (level - b)) / (n * n);
  const d = [-w[1] / n, w[0] / n];
  return <line x1={PX(px - d[0] * 9)} y1={PY(py - d[1] * 9)} x2={PX(px + d[0] * 9)} y2={PY(py + d[1] * 9)} stroke={color} strokeWidth={width} strokeDasharray={dash ? "8 6" : undefined} clipPath="url(#linclip)" />;
}
type LinS = { d: P2[]; w: [number, number]; b: number; hist: { t: number; loss: number }[]; mode: "log" | "svm"; q?: number[] };
function LinView({ s }: { s: LinS }) {
  const f = (q: P2) => s.w[0] * q.x + s.w[1] * q.y + s.b;
  const maxL = Math.max(...s.hist.map((h) => h.loss), 0.1);
  const last = s.hist[s.hist.length - 1];
  const tMax = 200;
  const HX = (t: number) => 436 + Math.sqrt(t / tMax) * 200;
  const HY = (l: number) => 268 - (l / maxL) * 90;
  const cells = [];
  if (Math.hypot(...s.w) > 1e-6)
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 18; j++) {
        const x = (i + 0.5) * (6 / 24) - 3;
        const y = (j + 0.5) * (5.6 / 18) - 2.8;
        const v = s.w[0] * x + s.w[1] * y + s.b;
        const p = 1 / (1 + Math.exp(-v));
        cells.push(<rect key={`${i}-${j}`} x={PX(x) - 7.8} y={PY(y) - 7.5} width={15.6} height={15} fill={v > 0 ? CYAN : PINK} fillOpacity={s.mode === "log" ? Math.abs(p - 0.5) * 0.55 : 0.12} />);
      }
  return (
    <svg viewBox="0 0 650 300" className="h-auto w-full">
      <clipPath id="linclip">
        <rect x={14} y={16} width={372} height={268} rx={8} />
      </clipPath>
      <g clipPath="url(#linclip)">{cells}</g>
      <rect x={14} y={16} width={372} height={268} rx={8} fill="none" stroke="currentColor" strokeOpacity={0.3} />
      {s.mode === "svm" && <Line w={s.w} b={s.b} level={1} color={CYAN} dash width={2.5} />}
      {s.mode === "svm" && <Line w={s.w} b={s.b} level={-1} color={PINK} dash width={2.5} />}
      <Line w={s.w} b={s.b} color={AMBER} width={4} />
      {s.d.map((q, i) => {
        const wrong = Math.hypot(...s.w) > 1e-6 && f(q) > 0 !== (q.c === 1);
        const sup = s.mode === "svm" && Math.hypot(...s.w) > 1e-6 && (q.c ? 1 : -1) * f(q) < 1.02;
        return (
          <g key={i}>
            {sup && <circle cx={PX(q.x)} cy={PY(q.y)} r={14} fill="none" stroke={VIOLET} strokeWidth={3} />}
            <circle cx={PX(q.x)} cy={PY(q.y)} r={8.5} fill={COL[q.c]} stroke="#0b1020" strokeWidth={1.2} />
            {wrong && (
              <text x={PX(q.x)} y={PY(q.y) + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill="#0b1020">
                ✗
              </text>
            )}
          </g>
        );
      })}
      <T x={420} y={36} size={14} b>
        Step {last.t}
      </T>
      <T x={420} y={62} size={14}>
        w = ({f2(s.w[0])}, {f2(s.w[1])})
      </T>
      <T x={420} y={84} size={14}>
        b = {f2(s.b)}
      </T>
      <T x={420} y={110} size={14}>
        loss = {f3(last.loss)}
      </T>
      {s.mode === "svm" && Math.hypot(...s.w) > 1e-6 && (
        <T x={420} y={134} size={14} b>
          margin = {f2(2 / Math.hypot(...s.w))}
        </T>
      )}
      <path d="M436 170 V268 H640" fill="none" stroke="currentColor" strokeOpacity={0.4} />
      <T x={442} y={166} size={13} o={0.7}>
        loss while training
      </T>
      <polyline points={s.hist.map((h) => `${HX(h.t)},${HY(h.loss)}`).join(" ")} fill="none" stroke={VIOLET} strokeWidth={3} />
      <circle cx={HX(last.t)} cy={HY(last.loss)} r={6} fill={VIOLET} />
    </svg>
  );
}

// ---------- logistic regression ----------
export const logreg = define<LinS>({
  id: "logistic-regression",
  input: "Features",
  output: "Probability of class 1",
  use: "Spam, fraud, churn and credit scoring. It is also a single neuron, and the last layer of a network that answers yes or no.",
  remember: ["The gradient is simply (prediction − truth) times the input.", "The border is where the probability is 0.5: a straight line in 2D.", "The size of the weights tells how sharp the change from 0 to 1 is."],
  bug: "Training on unscaled features: one large feature makes the steps jump, and the loss never settles.",
  defaults: { data: "clean", lr: 0.5 },
  thumb: 1,
  controls: [
    { kind: "choice", id: "data", label: "Data", options: [["clean", "Clean"], ["outlier", "One odd point"]] },
    { kind: "choice", id: "lr", label: "Learning rate", options: [[0.05, "0.05"], [0.5, "0.5"], [5, "5"]] },
  ],
  tries: [
    { label: "Watch the border turn", set: { data: "clean", lr: 0.5 }, look: "After one step the line is already roughly right. The rest of the training sharpens the probabilities." },
    { label: "Learn slowly", set: { data: "clean", lr: 0.05 }, look: "After 200 steps the loss is still higher: the direction is right, the steps are small." },
    { label: "One odd point", set: { data: "outlier", lr: 0.5 }, look: "The point stays on the wrong side. The model gives up on it instead of bending, because it can only draw a line." },
  ],
  code: (p) => `import numpy as np

${pyData(dataOf(p))}
y = np.array([${dataOf(p).map((q) => q.c).join(", ")}])
w, b, lr = np.zeros(2), 0.0, ${p.lr}  #@init

for step in range(200):
    p = 1 / (1 + np.exp(-(X @ w + b)))  #@fwd
    error = p - y  #@err
    w -= lr * X.T @ error / len(y)  #@step
    b -= lr * error.mean()

p = 1 / (1 + np.exp(-(X @ w + b)))
print(w.round(2), round(b, 2), p.round(2))  #@done`,
  check: "np.append(np.append(w, b), p)",
  run: (p) => {
    const d = dataOf(p);
    const lr = num(p, "lr");
    let w: [number, number] = [0, 0];
    let b = 0;
    const prob = () => d.map((q) => 1 / (1 + Math.exp(-(w[0] * q.x + w[1] * q.y + b))));
    const loss = (pr: number[]) => pr.reduce((a, v, i) => a - Math.log(Math.max(1e-12, d[i].c ? v : 1 - v)), 0) / d.length;
    let pr = prob();
    const hist = [{ t: 0, loss: loss(pr) }];
    const mk = (): LinS => ({ d, w: [...w], b, hist: [...hist], mode: "log" });
    const frames: Frame<LinS>[] = [
      { at: "init", note: "Start with zero weights. The model knows nothing yet, so every point gets probability **0.50**.", vars: [["w", "[0 0]"], ["b", 0]], s: mk() },
      { at: "err", note: "error = prediction − truth: −0.5 for every blue point (too low) and +0.5 for every pink one (too high).", vars: [["error", `[${pr.map((v, i) => short(v - d[i].c, 1)).join(" ")}]`]], s: mk(), ask: ask("The prediction is 0.5 and the truth is 1. In which direction must the score of this point go?", "Up", ["Up", "Down", "It is fine"]) },
    ];
    const show = [1, 2, 3, 5, 10, 25, 50, 100, 200];
    for (let t = 1; t <= 200; t++) {
      const e = pr.map((v, i) => v - d[i].c);
      w = [w[0] - (lr * e.reduce((a, v, i) => a + v * d[i].x, 0)) / d.length, w[1] - (lr * e.reduce((a, v, i) => a + v * d[i].y, 0)) / d.length];
      b -= (lr * e.reduce((a, v) => a + v, 0)) / d.length;
      pr = prob();
      if (show.includes(t) || t % 5 === 0) hist.push({ t, loss: loss(pr) });
      if (show.includes(t)) {
        const ok = pr.filter((v, i) => v > 0.5 === (d[i].c === 1)).length;
        frames.push({ at: "step", note: `After step ${t}: loss **${f3(loss(pr))}**, ${ok} of 12 points on the right side.${t === 1 ? " One step already turned the line to roughly the right place." : ""}`, vars: [["w", `[${w.map(f2).join(" ")}]`], ["b", f2(b)], ["loss", f3(loss(pr))]], s: mk() });
      }
    }
    const ok = pr.filter((v, i) => v > 0.5 === (d[i].c === 1)).length;
    frames.push({ at: "done", note: `Finished: ${ok} of 12 correct. The stronger the colour, the surer the model; along the amber line it says exactly 0.5.`, vars: [["p", `[${pr.map((v) => short(v)).join(" ")}]`]], s: mk(), ask: ask("What probability does the model give to a point exactly on the amber line?", "0.5", ["0", "1", "It cannot say"]) });
    return { frames, result: [...w, b, ...pr] };
  },
  View: LinView,
});

// ---------- linear SVM ----------
export const svm = define<LinS>({
  id: "svm",
  input: "Labelled points",
  output: "A border with a margin",
  use: "Small tables and text, and the classifier behind HOG pedestrian detection and R-CNN.",
  remember: ["Only the points on or inside the street matter: the support vectors.", "C sets the price of a point inside the street. Small C: wide and tolerant. Large C: narrow and strict.", "With a kernel such as RBF the same idea gives curved borders."],
  bug: "Labels 0 and 1 in the hinge loss: the formula needs −1 and +1.",
  defaults: { data: "clean", C: 10 },
  thumb: 1,
  controls: [
    { kind: "choice", id: "data", label: "Data", options: [["clean", "Clean"], ["outlier", "One odd point"]] },
    { kind: "choice", id: "C", label: "C, the price of errors", options: [[0.3, "0.3"], [1, "1"], [10, "10"]] },
  ],
  tries: [
    { label: "The widest street", set: { data: "clean", C: 10 }, look: "The street is held open by a few points with a violet ring. Moving any other point would change nothing." },
    { label: "A tolerant street", set: { data: "clean", C: 0.3 }, look: "Errors are cheap, so the street grows until every point lies inside it." },
    { label: "One odd point", set: { data: "outlier", C: 1 }, look: "The odd point pays its price and stays on the wrong side; the line hardly cares." },
  ],
  code: (p) => `import numpy as np

${pyData(dataOf(p))}
y = np.array([${dataOf(p).map((q) => (q.c ? 1 : -1)).join(", ")}])
w, b, C = np.zeros(2), 0.0, ${p.C}  #@init

for step in range(200):
    lr = 0.5 / (1 + 0.1 * step)
    score = X @ w + b
    bad = y * score < 1      # inside the street  #@bad
    pull = (y * bad) @ X / len(y)
    w += lr * (C * pull - w) / max(1, C)  #@step
    b += lr * C * (y * bad).mean() / max(1, C)

print(w.round(2), round(b, 2))
print("street width", round(2 / np.linalg.norm(w), 2))  #@done`,
  check: "np.append(w, b)",
  run: (p) => {
    const d = dataOf(p);
    const C = num(p, "C");
    let w: [number, number] = [0, 0];
    let b = 0;
    const L = (q: P2) => (q.c ? 1 : -1);
    const m = (q: P2) => L(q) * (w[0] * q.x + w[1] * q.y + b);
    const loss = () => (w[0] ** 2 + w[1] ** 2) / 2 / Math.max(1, C) + (Math.min(1, C) * d.reduce((a, q) => a + Math.max(0, 1 - m(q)), 0)) / d.length;
    const hist = [{ t: 0, loss: loss() }];
    const mk = (): LinS => ({ d, w: [...w], b, hist: [...hist], mode: "svm" });
    const frames: Frame<LinS>[] = [{ at: "init", note: "Labels are −1 and +1. The goal: every point on its side **and** outside the street between −1 and +1.", vars: [["w", "[0 0]"], ["C", C]], s: mk() }];
    const show = [1, 2, 5, 10, 25, 50, 100, 200];
    const n = d.length;
    for (let t = 1; t <= 200; t++) {
      const lr = 0.5 / (1 + 0.1 * (t - 1));
      const bad = d.map((q) => (m(q) < 1 ? 1 : 0));
      const pull = [d.reduce((a, q, i) => a + bad[i] * L(q) * q.x, 0) / n, d.reduce((a, q, i) => a + bad[i] * L(q) * q.y, 0) / n];
      const pb = d.reduce((a, q, i) => a + bad[i] * L(q), 0) / n;
      const k = lr / Math.max(1, C);
      w = [w[0] + k * (C * pull[0] - w[0]), w[1] + k * (C * pull[1] - w[1])];
      b += k * C * pb;
      if (show.includes(t) || t % 5 === 0) hist.push({ t, loss: loss() });
      if (show.includes(t)) {
        const inside = d.filter((q) => m(q) < 1).length;
        frames.push({
          at: t === 5 ? "bad" : "step",
          note: t === 5 ? `Only points inside the street or on the wrong side pull on the line. Right now that is **${inside}** of 12.` : `After step ${t} the street is **${f2(2 / Math.hypot(...w))}** wide. ${t === 1 ? "The points pull w towards their side." : "Two forces balance: the points push, and the penalty on w widens the street."}`,
          vars: [["w", `[${w.map(f2).join(" ")}]`], ["b", f2(b)], ["inside", inside]],
          s: mk(),
          ask: t === 5 ? ask("Which points change the border of an SVM?", "Only those on or inside the street", ["All of them equally", "The ones far from the border", "Only the wrong ones"]) : undefined,
        });
      }
    }
    const wrong = d.filter((q) => m(q) < 0).length;
    const sup = d.filter((q) => m(q) < 1.02).length;
    frames.push({ at: "done", note: `The street is **${f2(2 / Math.hypot(...w))}** wide, held by **${sup} support vectors** (violet rings). ${wrong ? `${wrong} point is on the wrong side.` : "No point is on the wrong side."}`, vars: [["width", f2(2 / Math.hypot(...w))]], s: mk() });
    return { frames, result: [...w, b] };
  },
  View: LinView,
});

// ---------- decision tree split ----------
const LOANS: [number, number, 0 | 1][] = [[3.2, 45, 1], [4.1, 31, 1], [2.8, 52, 1], [5.0, 38, 1], [3.6, 27, 1], [2.9, 44, 0], [1.9, 35, 0], [2.2, 48, 0], [1.5, 29, 0], [2.4, 57, 1]];
const gini = (l: number[]) => {
  if (!l.length) return 0;
  const p = l.reduce((a, v) => a + v, 0) / l.length;
  return 1 - p * p - (1 - p) * (1 - p);
};
type TreeS = { v: [number, 0 | 1][]; t?: number; g?: number; tried: { t: number; g: number }[]; best?: number; feat: string; base: number };
export const split = define<TreeS>({
  id: "tree-split",
  input: "Rows of a table with labels",
  output: "The best question",
  use: "The building block of decision trees, random forests, XGBoost and LightGBM, the usual winners on tables.",
  remember: ["Gini impurity is 0 for a pure group and 0.5 for a half-and-half group of two classes.", "Weigh the two sides by their size, or tiny pure groups always win.", "The scale of a feature does not matter: only the order of its values does."],
  bug: "Growing the tree until every leaf is pure: it memorizes the training rows. Limit the depth or the leaf size.",
  defaults: { feature: "income" },
  thumb: 1,
  controls: [{ kind: "choice", id: "feature", label: "Feature", options: [["income", "Income"], ["age", "Age"]] }],
  tries: [
    { label: "Ask about income", set: { feature: "income" }, look: "Lesson 5 tries only 2.5 (impurity 0.317). Trying every threshold finds an even better one, 2.3, with 0.171." },
    { label: "Ask about age", set: { feature: "age" }, look: "Even the best age question only gets from 0.48 to 0.40. A tree would choose income first." },
  ],
  code: (p) => {
    const f = p.feature === "income" ? 0 : 1;
    const d = LOANS.map((l) => [l[f], l[2]]).sort((a, b) => a[0] - b[0]);
    return `import numpy as np

${p.feature} = np.array([${d.map((q) => q[0]).join(", ")}])
repaid = np.array([${d.map((q) => q[1]).join(", ")}])

def gini(labels):
    p = labels.mean()
    return 1 - p**2 - (1 - p)**2

best_t, best_g = None, gini(repaid)  #@init
for a, b in zip(${p.feature}[:-1], ${p.feature}[1:]):
    t = (a + b) / 2
    left = repaid[${p.feature} <= t]
    right = repaid[${p.feature} > t]
    g = (len(left) * gini(left)
         + len(right) * gini(right)) / len(repaid)  #@try
    if g < best_g:
        best_t, best_g = t, g  #@best
print(f"${p.feature} > {best_t:.2f}, impurity {best_g:.3f}")  #@done`;
  },
  check: "[best_t, best_g]",
  run: (p) => {
    const f = p.feature === "income" ? 0 : 1;
    const v = LOANS.map((l) => [l[f], l[2]] as [number, 0 | 1]).sort((a, b) => a[0] - b[0]);
    const base = gini(v.map((q) => q[1]));
    let bt = NaN;
    let bg = base;
    const tried: { t: number; g: number }[] = [];
    const feat = String(p.feature);
    const frames: Frame<TreeS>[] = [{ at: "init", note: `Ten loans sorted by ${feat}: 6 repaid, 4 not. Before any question the impurity is 1 − 0.6² − 0.4² = **${f2(base)}**.`, vars: [["best_g", f3(base)]], s: { v, tried: [], feat, base } }];
    for (let i = 0; i < 9; i++) {
      const t = (v[i][0] + v[i + 1][0]) / 2;
      const L = v.filter((q) => q[0] <= t).map((q) => q[1]);
      const R = v.filter((q) => q[0] > t).map((q) => q[1]);
      const g = (L.length * gini(L) + R.length * gini(R)) / 10;
      tried.push({ t, g });
      const better = g < bg - 1e-12;
      if (better) [bt, bg] = [t, g];
      const say = (l: number[]) => `${l.filter((q) => q).length} of ${l.length} repaid`;
      frames.push({
        at: better ? "best" : "try",
        note: `${feat} > ${short(t)}? Left: ${say(L)}. Right: ${say(R)}. Weighted impurity **${f3(g)}**${better ? ", the best so far." : ", not better."}`,
        vars: [["t", short(t)], ["g", f3(g)], ["best_t", short(bt)], ["best_g", f3(bg)]],
        s: { v, t, g, tried: [...tried], best: bt, feat, base },
        ask: i === 0 || i === 3 ? ask(`Left of the line: ${say(L)}. Right of it: ${say(R)}. Is this the best question so far?`, better ? "Yes" : "No", ["Yes", "No"]) : undefined,
      });
    }
    frames.push({ at: "done", note: `The winner is **${feat} > ${short(bt)}**, with impurity ${f3(bg)} instead of ${f2(base)}. The tree now repeats the search inside each side.`, vars: [["best_t", short(bt)], ["best_g", f3(bg)]], s: { v, tried, best: bt, t: bt, g: bg, feat, base } });
    return { frames, result: [bt, bg] };
  },
  View: ({ s }) => {
    const lo = s.v[0][0];
    const hi = s.v[9][0];
    const X = (v: number) => 50 + ((v - lo) / (hi - lo)) * 550;
    const Y = (g: number) => 266 - (g / 0.5) * 120;
    return (
      <svg viewBox="0 0 650 300" className="h-auto w-full">
        <circle cx={58} cy={18} r={7} fill={CYAN} />
        <T x={72} y={23}>repaid</T>
        <circle cx={142} cy={18} r={7} fill={PINK} />
        <T x={156} y={23}>not repaid</T>
        {s.t !== undefined && (
          <g>
            <rect x={24} y={36} width={X(s.t) - 24} height={74} rx={8} fill={VIOLET} fillOpacity={0.1} />
            <rect x={X(s.t)} y={36} width={628 - X(s.t)} height={74} rx={8} fill={AMBER} fillOpacity={0.12} />
            <line x1={X(s.t)} x2={X(s.t)} y1={32} y2={114} stroke={AMBER} strokeWidth={4} />
          </g>
        )}
        <line x1={24} x2={628} y1={74} y2={74} stroke="currentColor" strokeOpacity={0.3} />
        {s.v.map((q, i) => (
          <g key={i}>
            <circle cx={X(q[0])} cy={74} r={11} fill={COL[q[1]]} />
            <T x={X(q[0])} y={i % 2 ? 104 : 56} a="middle" size={12.5} o={0.8}>
              {q[0]}
            </T>
          </g>
        ))}
        <T x={24} y={138} size={13.5} b o={0.8}>
          Impurity of each question (lower is better)
        </T>
        <line x1={50} x2={628} y1={266} y2={266} stroke="currentColor" strokeOpacity={0.4} />
        <line x1={50} x2={628} y1={Y(s.base)} y2={Y(s.base)} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="6 5" />
        <T x={628} y={Y(s.base) - 6} a="end" size={13} o={0.75}>
          before: {f2(s.base)}
        </T>
        {s.tried.map((q) => (
          <g key={q.t}>
            <rect x={X(q.t) - 12} y={Y(q.g)} width={24} height={266 - Y(q.g)} rx={4} fill={q.t === s.best ? GREEN : CYAN} fillOpacity={q.t === s.best ? 0.7 : 0.3} stroke={q.t === s.t ? AMBER : "none"} strokeWidth={3} />
            {(q.t === s.best || q.t === s.t) && (
              <T x={X(q.t)} y={284} a="middle" size={13} b>
                {f3(q.g)}
              </T>
            )}
          </g>
        ))}
      </svg>
    );
  },
});

// ---------- naive Bayes ----------
const SPAM = ["win money now", "win a free prize", "free money offer"];
const HAM = ["meeting at noon", "lunch money for school", "are you free at noon"];
const MSG: Record<string, string> = { a: "free money now", b: "meeting now", c: "free lunch at noon", d: "win win win" };
type NbS = { words: string[]; s: number[]; h: number[]; i: number; score: number[]; end?: boolean };
export const bayes = define<NbS>({
  id: "naive-bayes",
  input: "Word counts per class",
  output: "Spam or not",
  use: "The classic spam filter, topic labels for short texts, and a baseline that trains in milliseconds.",
  remember: ["“Naive” means it treats words as independent. That is false, and it works well anyway.", "Add 1 to every count, or one unseen word makes the whole product zero.", "Add logarithms instead of multiplying many tiny numbers."],
  bug: "Leaving out the +1 (Laplace smoothing): a single new word gives probability 0 and vetoes everything else.",
  defaults: { msg: "a" },
  thumb: 1,
  controls: [{ kind: "choice", id: "msg", label: "Message", options: Object.entries(MSG).map(([k, v]) => [k, v]) }],
  tries: [
    { label: "Spam words add up", set: { msg: "a" }, look: "“free” and “money” appear in both classes. Together with “now” they are enough for spam." },
    { label: "Innocent words answer back", set: { msg: "c" }, look: "“free” points to spam, but “lunch”, “at” and “noon” pull harder the other way." },
  ],
  code: (p) => `import numpy as np

spam = ${JSON.stringify(SPAM).replace(/,/g, ", ")}
good = ${JSON.stringify(HAM).replace(/,/g, ", ")}
message = "${MSG[p.msg]}"

s_words = " ".join(spam).split()  #@count
g_words = " ".join(good).split()
V = len(set(s_words + g_words))   # different words

score = 0.0    # log odds; both classes equally common
for word in message.split():
    ps = (s_words.count(word) + 1) / (len(s_words) + V)
    pg = (g_words.count(word) + 1) / (len(g_words) + V)
    score += np.log(ps / pg)  #@word
prob = 1 / (1 + np.exp(-score))  #@prob
print("spam" if prob > 0.5 else "good", round(prob, 3))`,
  check: "[score, prob]",
  run: (p) => {
    const sw = SPAM.join(" ").split(" ");
    const gw = HAM.join(" ").split(" ");
    const V = new Set([...sw, ...gw]).size;
    const words = MSG[p.msg].split(" ");
    const cs = words.map((w) => sw.filter((q) => q === w).length);
    const cg = words.map((w) => gw.filter((q) => q === w).length);
    const add = words.map((_, i) => Math.log((cs[i] + 1) / (sw.length + V) / ((cg[i] + 1) / (gw.length + V))));
    const base = { words, s: cs, h: cg };
    const frames: Frame<NbS>[] = [{ at: "count", note: `Training is counting: ${sw.length} words in the spam messages, ${gw.length} in the good ones, **${V} different** words in all.`, vars: [["len(s_words)", sw.length], ["len(g_words)", gw.length], ["V", V]], s: { ...base, i: -1, score: [] } }];
    let sum = 0;
    const score: number[] = [];
    words.forEach((w, i) => {
      sum += add[i];
      score.push(add[i]);
      frames.push({
        at: "word",
        note: `“${w}”: ${cs[i]} time${cs[i] === 1 ? "" : "s"} in spam, ${cg[i]} in good mail. With the +1 it is **${short((cs[i] + 1) / (sw.length + V) / ((cg[i] + 1) / (gw.length + V)))} times** as likely in spam. Log odds so far: ${f2(sum)}.`,
        vars: [["ps", `${cs[i] + 1}/${sw.length + V}`], ["pg", `${cg[i] + 1}/${gw.length + V}`], ["score", f2(sum)]],
        s: { ...base, i, score: [...score] },
        ask: i === 0 ? ask(`“${w}” appears ${cs[i]} times in spam and ${cg[i]} times in good mail. Which way does it push?`, add[i] > 0 ? "Towards spam" : "Towards good", ["Towards spam", "Towards good", "Not at all"]) : undefined,
      });
    });
    const prob = 1 / (1 + Math.exp(-sum));
    frames.push({ at: "prob", note: `The sigmoid turns the sum into a probability: **${short(prob * 100, 1)}% spam**. The answer is **${prob > 0.5 ? "spam" : "good"}**.`, vars: [["prob", f3(prob)]], s: { ...base, i: -1, score, end: true }, ask: ask(`The log odds are ${f2(sum)}. What does the filter say?`, sum > 0 ? "Spam" : "Good", ["Spam", "Good"]) });
    return { frames, result: [sum, prob] };
  },
  View: ({ s }) => {
    const X = (v: number) => 420 + v * 72;
    let run = 0;
    return (
      <svg viewBox="0 0 650 300" className="h-auto w-full">
        <T x={20} y={28} size={13.5} b o={0.8}>
          word
        </T>
        <T x={104} y={28} size={13.5} b fill={PINK}>
          in spam
        </T>
        <T x={176} y={28} size={13.5} b fill={CYAN}>
          in good
        </T>
        <T x={410} y={28} size={13.5} b a="end" fill={CYAN}>
          ← good
        </T>
        <T x={430} y={28} size={13.5} b fill={PINK}>
          spam →
        </T>
        <line x1={420} x2={420} y1={38} y2={282} stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} />
        {s.words.map((w, i) => {
          const v = s.score[i];
          const from = run;
          if (v !== undefined) run += v;
          return (
            <g key={i} opacity={s.i >= 0 && s.i < i ? 0.35 : 1}>
              <rect x={12} y={40 + i * 44} width={226} height={36} rx={8} fill={i === s.i ? AMBER : "currentColor"} fillOpacity={i === s.i ? 0.25 : 0.05} />
              <T x={22} y={63 + i * 44} b>
                {w}
              </T>
              <T x={124} y={63 + i * 44} a="middle">{s.s[i]}</T>
              <T x={196} y={63 + i * 44} a="middle">{s.h[i]}</T>
              {v !== undefined && (
                <g>
                  <rect x={Math.min(X(from), X(from + v))} y={44 + i * 44} width={Math.max(3, Math.abs(v) * 72)} height={28} rx={4} fill={v > 0 ? PINK : CYAN} fillOpacity={0.6} />
                  <T x={v > 0 ? X(from + v) + 6 : X(from + v) - 6} y={63 + i * 44} a={v > 0 ? "start" : "end"} size={13.5} b>
                    {(v > 0 ? "+" : "") + f2(v)}
                  </T>
                </g>
              )}
            </g>
          );
        })}
        {s.score.length > 0 && (
          <g>
            <circle cx={X(run)} cy={244} r={11} fill={run > 0 ? PINK : CYAN} stroke="currentColor" strokeWidth={2.5} />
            <T x={X(run)} y={276} a="middle" size={15} b>
              {s.end ? `${short(100 / (1 + Math.exp(-run)), 1)}% spam` : `sum ${f2(run)}`}
            </T>
          </g>
        )}
      </svg>
    );
  },
});

// ---------- softmax + cross-entropy ----------
const CLS = ["cat", "dog", "bird"];
type SmS = { z: number[]; e?: number[]; p?: number[]; loss?: number; t: number; pick?: boolean };
export const softmax = define<SmS>({
  id: "softmax",
  input: "One raw score per class",
  output: "Probabilities and a loss",
  use: "The last layer and the loss of every image classifier, of the class head of a detector, and of every language model.",
  remember: ["Probabilities are positive and add up to 1.", "Only differences between scores matter: adding 5 to all of them changes nothing.", "The loss is −ln of the probability given to the true class. It explodes when the model is sure and wrong."],
  bug: "Applying softmax before nn.CrossEntropyLoss: PyTorch does it inside the loss, so it happens twice and training slows down.",
  defaults: { z0: 2, z1: 1, z2: 0.1, truth: 0 },
  live: true,
  thumb: 1,
  controls: [
    { kind: "range", id: "z0", label: "Score cat", min: -3, max: 5, step: 0.1 },
    { kind: "range", id: "z1", label: "Score dog", min: -3, max: 5, step: 0.1 },
    { kind: "range", id: "z2", label: "Score bird", min: -3, max: 5, step: 0.1 },
    { kind: "choice", id: "truth", label: "True class", options: [[0, "cat"], [1, "dog"], [2, "bird"]] },
  ],
  tries: [
    { label: "Right and fairly sure", set: { z0: 2, z1: 1, z2: 0.1, truth: 0 }, look: "Cat gets 0.66, and the loss is 0.42." },
    { label: "Sure and wrong", set: { z0: 5, z1: 1, z2: 0, truth: 2 }, look: "The model gives 0.007 to the truth. The loss jumps to about 5: this example will pull hard on the weights." },
    { label: "No idea", set: { z0: 1, z1: 1, z2: 1, truth: 0 }, look: "Equal scores give 1/3 each and a loss of ln 3 = 1.10: the loss of an untrained 3-class model." },
  ],
  code: (p) => `import numpy as np

names = ["cat", "dog", "bird"]
z = np.array([${p.z0}, ${p.z1}, ${p.z2}])   # raw scores (logits)
truth = ${p.truth}

e = np.exp(z - z.max())     # same result, no overflow  #@exp
p = e / e.sum()  #@norm
print(names[p.argmax()], p.round(3))  #@pick
loss = -np.log(p[truth])  #@loss
print("loss", round(loss, 3))`,
  check: "np.append(p, loss)",
  run: (p) => {
    const z = [num(p, "z0"), num(p, "z1"), num(p, "z2")];
    const t = num(p, "truth");
    const m = Math.max(...z);
    const e = z.map((v) => Math.exp(v - m));
    const sum = e.reduce((a, b) => a + b, 0);
    const pr = e.map((v) => v / sum);
    const loss = -Math.log(pr[t]);
    const win = pr.indexOf(Math.max(...pr));
    return {
      result: [...pr, loss],
      frames: [
        { at: "exp", note: `Subtract the largest score and take exp: **${e.map((v) => f2(v)).join(", ")}**. All positive, and larger scores win by more.`, vars: [["e", `[${e.map(f3).join(" ")}]`]], s: { z, e, t } },
        { at: "norm", note: `Divide by their sum, ${f2(sum)}. The results add up to 1: **${pr.map((v) => f2(v)).join(", ")}**.`, vars: [["sum", f3(sum)], ["p", `[${pr.map(f3).join(" ")}]`]], s: { z, e, p: pr, t }, ask: ask("What do the three outputs add up to after softmax?", "1", ["3", "The sum of the scores", "It depends"]) },
        { at: "pick", note: `The prediction is the class with the highest probability: **${CLS[win]}**.`, vars: [["argmax", `${win} (${CLS[win]})`]], s: { z, e, p: pr, t, pick: true } },
        { at: "loss", note: `The truth is ${CLS[t]}, which got ${f3(pr[t])}. The loss is −ln(${f3(pr[t])}) = **${f3(loss)}**. ${loss < 0.5 ? "Low: a good answer." : loss < 1.2 ? "Medium: the model is unsure." : "High: the model is sure of something wrong."}`, vars: [["loss", f3(loss)]], s: { z, e, p: pr, t, pick: true, loss }, ask: ask("Which number does the cross-entropy loss look at?", `The probability of ${CLS[t]}, the true class`, ["The highest probability", "All three equally", "The raw scores"]) },
      ],
    };
  },
  View: ({ s }) => {
    const Z = (v: number) => 128 + v * 20;
    return (
      <svg viewBox="0 0 650 290" className="h-auto w-full">
        {[["raw score", 60], ["exp", 262], ["probability", 392]].map(([t, x]) => (
          <T key={t} x={Number(x)} y={26} size={13.5} b o={0.8}>
            {t}
          </T>
        ))}
        {CLS.map((n, i) => {
          const y = 44 + i * 58;
          const won = s.pick && s.p && s.p[i] === Math.max(...s.p);
          return (
            <g key={n}>
              <rect x={8} y={y} width={634} height={48} rx={10} fill={won ? GREEN : "currentColor"} fillOpacity={won ? 0.16 : 0.04} stroke={s.loss !== undefined && i === s.t ? AMBER : "none"} strokeWidth={3} />
              <T x={20} y={y + 30} size={15} b>
                {n}
              </T>
              <line x1={Z(0)} x2={Z(0)} y1={y + 6} y2={y + 42} stroke="currentColor" strokeOpacity={0.4} />
              <rect x={Math.min(Z(0), Z(s.z[i]))} y={y + 12} width={Math.abs(s.z[i]) * 20} height={24} rx={4} fill={VIOLET} fillOpacity={0.5} />
              <T x={(s.z[i] >= 0 ? Z(s.z[i]) : Z(0)) + 6} y={y + 30} size={14}>
                {short(s.z[i], 1)}
              </T>
              <T x={262} y={y + 30} size={15}>
                {s.e ? f2(s.e[i]) : ""}
              </T>
              {s.p && (
                <g>
                  <rect x={392} y={y + 12} width={Math.max(2, s.p[i] * 180)} height={24} rx={4} fill={CYAN} fillOpacity={0.6} />
                  <T x={400 + s.p[i] * 180} y={y + 30} size={15} b>
                    {f3(s.p[i])}
                  </T>
                </g>
              )}
            </g>
          );
        })}
        <T x={20} y={250} size={14} o={0.85}>
          {s.loss === undefined ? "" : `Amber frame: the true class. Loss = −ln(${f3(s.p![s.t])}) = `}
        </T>
        {s.loss !== undefined && (
          <T x={392} y={252} size={22} b>
            {f3(s.loss)}
          </T>
        )}
      </svg>
    );
  },
});

// ---------- threshold and metrics ----------
const SCORES: [number, 0 | 1][] = [[0.96, 1], [0.91, 1], [0.83, 0], [0.74, 1], [0.66, 1], [0.52, 0], [0.41, 1], [0.33, 0], [0.18, 0], [0.07, 0]];
type MetS = { n: number; thr: number; c: { tp: number; fp: number; fn: number; tn: number }; m: [string, number][] };
export const metrics = define<MetS>({
  id: "metrics",
  input: "Scores, true labels, a threshold",
  output: "Precision, recall and F1",
  use: "Every report on a classifier, and choosing the threshold before a model goes live.",
  remember: ["Precision: of what I flagged, how much was right? Recall: of what I should have found, how much did I find?", "A higher threshold usually raises precision and always lowers or keeps recall.", "Accuracy misleads when one class is rare."],
  bug: "Choosing the threshold on the test set. Choose it on the validation set, then measure once on the test set.",
  defaults: { thr: 0.5 },
  thumb: 1,
  controls: [{ kind: "range", id: "thr", label: "Threshold", min: 0.05, max: 0.95, step: 0.05 }],
  tries: [
    { label: "The default", set: { thr: 0.5 }, look: "4 hits, 2 false alarms, 1 miss: precision 0.67, recall 0.8." },
    { label: "Miss nothing", set: { thr: 0.4 }, look: "All 5 patients are found: recall 1. Precision rises too this time, because the one extra alarm is a real patient." },
    { label: "No false alarms", set: { thr: 0.85 }, look: "Every alarm is right, precision 1, but only 2 of the 5 patients are found." },
  ],
  code: (p) => `import numpy as np

score = np.array([${SCORES.slice(0, 5).map((q) => q[0]).join(", ")},
                  ${SCORES.slice(5).map((q) => q[0]).join(", ")}])
sick = np.array([${SCORES.map((q) => q[1]).join(", ")}])
threshold = ${p.thr}

flag = score >= threshold  #@flag
tp = np.sum(flag & (sick == 1))   # found
fp = np.sum(flag & (sick == 0))   # false alarm
fn = np.sum(~flag & (sick == 1))  # missed
tn = np.sum(~flag & (sick == 0))  # left alone

precision = tp / max(tp + fp, 1)  #@prec
recall = tp / max(tp + fn, 1)  #@rec
f1 = 2 * precision * recall / max(precision + recall, 1e-9)  #@f1
print(tp, fp, fn, tn)
print(round(precision, 2), round(recall, 2), round(f1, 2))`,
  check: "[tp, fp, fn, tn, precision, recall, f1]",
  run: (p) => {
    const thr = num(p, "thr");
    const c = { tp: 0, fp: 0, fn: 0, tn: 0 };
    const frames: Frame<MetS>[] = [];
    const LAB = { tp: "a hit (TP)", fp: "a false alarm (FP)", fn: "a miss (FN)", tn: "correctly left alone (TN)" };
    SCORES.forEach(([s, y], i) => {
      const flag = s >= thr - 1e-9;
      const k = flag ? (y ? "tp" : "fp") : y ? "fn" : "tn";
      c[k]++;
      frames.push({
        at: "flag",
        note: `Score ${s} is ${flag ? "at or above" : "below"} ${thr}, and the patient is ${y ? "sick" : "healthy"}: **${LAB[k]}**.`,
        vars: [["tp, fp", `${c.tp}, ${c.fp}`], ["fn, tn", `${c.fn}, ${c.tn}`]],
        s: { n: i + 1, thr, c: { ...c }, m: [] },
        ask: i === 2 || i === 6 ? ask(`Score ${s}, threshold ${thr}, and the patient is ${y ? "sick" : "healthy"}. What is this?`, LAB[k], Object.values(LAB)) : undefined,
      });
    });
    const P = c.tp / Math.max(1, c.tp + c.fp);
    const R = c.tp / Math.max(1, c.tp + c.fn);
    const F = (2 * P * R) / Math.max(P + R, 1e-9);
    const m: [string, number][] = [["Precision", P], ["Recall", R], ["F1", F]];
    const st = (k: number): MetS => ({ n: 10, thr, c: { ...c }, m: m.slice(0, k) });
    frames.push({ at: "prec", note: `Precision: ${c.tp} right out of ${c.tp + c.fp} alarms = **${f2(P)}**.`, vars: [["precision", f3(P)]], s: st(1), ask: ask(`${c.tp} hits and ${c.fp} false alarms. What is the precision?`, `${c.tp} / ${c.tp + c.fp}`, [`${c.tp} / 10`, `${c.tp} / ${c.tp + c.fn || 5}`, `${c.fp} / ${c.tp + c.fp}`]) });
    frames.push({ at: "rec", note: `Recall: ${c.tp} found out of ${c.tp + c.fn} sick patients = **${f2(R)}**.`, vars: [["precision", f3(P)], ["recall", f3(R)]], s: st(2) });
    frames.push({ at: "f1", note: `F1 combines both and is pulled towards the weaker one: **${f2(F)}**. Move the threshold to see the trade.`, vars: [["f1", f3(F)]], s: st(3) });
    return { frames, result: [c.tp, c.fp, c.fn, c.tn, P, R, F] };
  },
  View: ({ s }) => {
    const box = (k: "tp" | "fp" | "fn" | "tn", x: number, y: number, col: string, t: string) => (
      <g>
        <rect x={x} y={y} width={102} height={70} rx={10} fill={col} fillOpacity={0.2} stroke={col} strokeWidth={2} />
        <T x={x + 51} y={y + 37} a="middle" size={24} b>
          {s.c[k]}
        </T>
        <T x={x + 51} y={y + 58} a="middle" size={13} o={0.85}>
          {t}
        </T>
      </g>
    );
    return (
      <svg viewBox="0 0 650 300" className="h-auto w-full">
        {SCORES.map(([v, y], i) => {
          const flag = v >= s.thr - 1e-9;
          const x = 24 + (1 - v) * 0 + i * 23.5;
          return (
            <g key={i} opacity={i < s.n ? 1 : 0.3}>
              <rect x={x} y={250 - v * 200} width={18} height={v * 200} rx={4} fill={y ? PINK : CYAN} fillOpacity={flag ? 0.85 : 0.3} stroke={i === s.n - 1 && !s.m.length ? AMBER : "none"} strokeWidth={3.5} />
            </g>
          );
        })}
        <line x1={16} x2={264} y1={250 - s.thr * 200} y2={250 - s.thr * 200} stroke={AMBER} strokeWidth={3} strokeDasharray="8 5" />
        <T x={16} y={24} size={13.5} b fill={AMBER}>
          threshold {short(s.thr)}
        </T>
        <line x1={16} x2={264} y1={250} y2={250} stroke="currentColor" strokeOpacity={0.4} />
        <circle cx={26} cy={276} r={7} fill={PINK} />
        <T x={38} y={281}>sick</T>
        <circle cx={92} cy={276} r={7} fill={CYAN} />
        <T x={104} y={281}>healthy</T>
        <T x={352} y={34} size={13.5} b a="middle" o={0.8}>
          sick
        </T>
        <T x={460} y={34} size={13.5} b a="middle" o={0.8}>
          healthy
        </T>
        {box("tp", 300, 44, GREEN, "found")}
        {box("fp", 409, 44, AMBER, "false alarm")}
        {box("fn", 300, 121, PINK, "missed")}
        {box("tn", 409, 121, CYAN, "left alone")}
        <T x={300} y={214} size={13} o={0.7}>
          top row: flagged by the model
        </T>
        {s.m.map(([n, v], i) => (
          <g key={n}>
            <T x={530} y={62 + i * 56} size={14}>
              {n}
            </T>
            <T x={642} y={62 + i * 56} a="end" size={16} b>
              {f2(v)}
            </T>
            <rect x={530} y={70 + i * 56} width={112} height={12} rx={6} fill="currentColor" fillOpacity={0.1} />
            <rect x={530} y={70 + i * 56} width={112 * v} height={12} rx={6} fill={VIOLET} />
          </g>
        ))}
      </svg>
    );
  },
});
