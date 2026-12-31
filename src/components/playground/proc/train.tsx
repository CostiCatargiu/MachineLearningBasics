"use client";

import { AMBER, CYAN, GREEN, PINK, T, VIOLET } from "./kit";
import { ask, define, f2, f3, num, short } from "./types";
import type { Frame } from "./types";

// ---------- gradient descent ----------
type GdS = { path: number[]; slope?: number };
export const gd = define<GdS>({
  id: "gradient-descent",
  input: "A loss and a start",
  output: "The weight with the lowest loss",
  use: "Training every neural network. Adam and SGD with momentum are refinements of these three lines.",
  remember: ["Minus the slope: the gradient points uphill.", "Steps shrink by themselves near the bottom, because the slope does.", "If the loss grows from step to step, lower the learning rate first."],
  bug: "Forgetting optimizer.zero_grad() in PyTorch: gradients add up from step to step, and the updates become wrong.",
  defaults: { lr: 0.2, w0: 0 },
  thumb: 1,
  controls: [
    { kind: "choice", id: "lr", label: "Learning rate", options: [[0.02, "0.02"], [0.2, "0.2"], [0.5, "0.5"], [0.9, "0.9"], [1.05, "1.05"]] },
    { kind: "range", id: "w0", label: "Start at w", min: -1, max: 7, step: 0.5 },
  ],
  tries: [
    { label: "A good rate", set: { lr: 0.2, w0: 0 }, look: "Every step covers 40% of the distance that is left." },
    { label: "Too small", set: { lr: 0.02, w0: 0 }, look: "After 8 steps the weight is still far from 3." },
    { label: "Overshooting", set: { lr: 0.9, w0: 0 }, look: "It jumps from side to side, but still gets closer." },
    { label: "Diverging", set: { lr: 1.05, w0: 1 }, look: "Every jump lands farther away. The loss grows: the classic sign of a rate that is too high." },
    { label: "One perfect step", set: { lr: 0.5, w0: 6 }, look: "On this bowl 0.5 lands exactly on the minimum. On a real loss no such rate exists." },
  ],
  code: (p) => `def loss(w):
    return (w - 3) ** 2

def slope(w):
    return 2 * (w - 3)

w, lr = ${p.w0}, ${p.lr}  #@init
path = [w]
for step in range(8):
    g = slope(w)
    w = w - lr * g  #@step
    path.append(w)
print([round(v, 3) for v in path])  #@done`,
  check: "path",
  run: (p) => {
    const lr = num(p, "lr");
    let w = num(p, "w0");
    const path = [w];
    const frames: Frame<GdS>[] = [{ at: "init", note: `Start at w = ${w}, where the loss is (${w} − 3)² = **${short((w - 3) ** 2)}**.`, vars: [["w", w], ["loss", short((w - 3) ** 2)]], s: { path: [...path], slope: 2 * (w - 3) } }];
    for (let i = 1; i <= 8; i++) {
      const g = 2 * (w - 3);
      const nw = w - lr * g;
      const old = w;
      w = nw;
      path.push(w);
      frames.push({
        at: "step",
        note: `Slope ${short(g)}: ${g < 0 ? "downhill is to the right" : g > 0 ? "downhill is to the left" : "flat"}. w ← ${short(old)} − ${lr} · ${g < 0 ? `(${short(g)})` : short(g)} = **${short(w, 3)}**, loss ${short((w - 3) ** 2, 3)}.`,
        vars: [["g", short(g)], ["w", short(w, 3)], ["loss", short((w - 3) ** 2, 3)]],
        s: { path: [...path], slope: 2 * (w - 3) },
        ask: i === 1 || i === 3 ? ask(`The slope is ${short(g)}. Which way does w move?`, g < 0 ? "Right, to a larger w" : g > 0 ? "Left, to a smaller w" : "It stays", ["Right, to a larger w", "Left, to a smaller w", "It stays"]) : undefined,
      });
    }
    const L0 = (path[0] - 3) ** 2;
    const L = (w - 3) ** 2;
    frames.push({ at: "done", note: L > L0 && L0 > 0 ? "The loss **grew**. The learning rate is too high for this slope." : L < 0.01 ? `The minimum at w = 3 is reached: loss **${short(L, 4)}**.` : `After 8 steps the loss is ${short(L, 3)}. More steps, or a better rate, would bring it lower.`, s: { path } });
    return { frames, result: path };
  },
  View: ({ s }) => {
    const X = (w: number) => 60 + (Math.max(-2.2, Math.min(8.2, w)) + 2) * 54;
    const Y = (l: number) => 262 - Math.min(26, l) * 9;
    const pts = Array.from({ length: 81 }, (_, i) => -2 + i * 0.125);
    const last = s.path[s.path.length - 1];
    return (
      <svg viewBox="0 0 650 300" className="h-auto w-full">
        <line x1={50} x2={610} y1={264} y2={264} stroke="currentColor" strokeOpacity={0.45} />
        {[-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
          <T key={w} x={X(w)} y={284} a="middle" size={13} o={w === 3 ? 1 : 0.6} b={w === 3}>
            {w}
          </T>
        ))}
        <polyline points={pts.map((w) => `${X(w)},${Y((w - 3) ** 2)}`).join(" ")} fill="none" stroke={VIOLET} strokeWidth={3.5} />
        {s.path.slice(1).map((w, i) => (
          <line key={i} x1={X(s.path[i])} y1={Y((s.path[i] - 3) ** 2)} x2={X(w)} y2={Y((w - 3) ** 2)} stroke={AMBER} strokeWidth={2.5} strokeOpacity={i === s.path.length - 2 ? 1 : 0.4} />
        ))}
        {s.path.map((w, i) => (
          <circle key={i} cx={X(w)} cy={Y((w - 3) ** 2)} r={i === s.path.length - 1 ? 10 : 5} fill={i === s.path.length - 1 ? GREEN : AMBER} fillOpacity={i === s.path.length - 1 ? 1 : 0.7} />
        ))}
        {s.slope !== undefined && Math.abs(last) < 9 && (
          <line x1={X(last - 0.7)} x2={X(last + 0.7)} y1={262 - ((last - 3) ** 2 - 0.7 * s.slope) * 9} y2={262 - ((last - 3) ** 2 + 0.7 * s.slope) * 9} stroke={CYAN} strokeWidth={3} strokeDasharray="6 4" />
        )}
        <T x={330} y={36} a="middle" size={15} b>
          loss = (w − 3)²
        </T>
        <T x={330} y={58} a="middle" size={13.5} o={0.75}>
          green: the weight now · dashed: the slope there
        </T>
      </svg>
    );
  },
});

// ---------- backpropagation ----------
type BpS = { v: Record<string, number>; g: Record<string, number>; at: string; back: boolean };
export const backprop = define<BpS>({
  id: "backpropagation",
  input: "One neuron, one example",
  output: "A gradient for every weight",
  use: "loss.backward() in PyTorch does exactly this, for millions of weights in one backward pass.",
  remember: ["Slopes along a chain multiply.", "The backward pass reuses the values of the forward pass, which is why training needs more memory than prediction.", "A sigmoid slope is at most 0.25, so many sigmoids in a row make the gradient vanish."],
  bug: "Updating a weight before all gradients are computed: the later gradients then use a mix of old and new weights.",
  defaults: { x: 1.5, w: 0.8, b: -0.5, t: 1 },
  live: true,
  thumb: 0.75,
  controls: [
    { kind: "range", id: "x", label: "Input x", min: -2, max: 3, step: 0.5 },
    { kind: "range", id: "w", label: "Weight w", min: -2, max: 3, step: 0.1 },
    { kind: "range", id: "b", label: "Bias b", min: -2, max: 2, step: 0.1 },
    { kind: "choice", id: "t", label: "Target", options: [[0, "0"], [1, "1"]] },
  ],
  tries: [
    { label: "A normal step", set: { x: 1.5, w: 0.8, b: -0.5, t: 1 }, look: "The output 0.67 is too low, so both gradients are negative and the update raises w and b." },
    { label: "A saturated neuron", set: { x: 3, w: 2.5, b: 1, t: 0 }, look: "The answer is completely wrong, yet the gradient is almost 0: the sigmoid is flat out there. That is the vanishing gradient." },
    { label: "An input of 0", set: { x: 0, w: 0.8, b: -0.5, t: 1 }, look: "dw is 0: a weight learns nothing from an input that is off. Only the bias moves." },
  ],
  code: (p) => `import numpy as np

x, target = ${p.x}, ${p.t}
w, b, lr = ${p.w}, ${p.b}, 1.0

# forward
z = w * x + b  #@z
a = 1 / (1 + np.exp(-z))  #@a
loss = (a - target) ** 2  #@loss

# backward: multiply the slopes
da = 2 * (a - target)  #@da
dz = da * a * (1 - a)  #@dz
dw = dz * x  #@dw
db = dz * 1  #@db

w, b = w - lr * dw, b - lr * db  #@upd
print(round(dw, 4), round(db, 4), round(w, 3), round(b, 3))`,
  check: "[z, a, loss, da, dz, dw, db, w, b]",
  run: (p) => {
    const [x, w, b, t] = ["x", "w", "b", "t"].map((k) => num(p, k));
    const z = w * x + b;
    const a = 1 / (1 + Math.exp(-z));
    const loss = (a - t) ** 2;
    const da = 2 * (a - t);
    const dz = da * a * (1 - a);
    const dw = dz * x;
    const nw = w - dw;
    const nb = b - dz;
    const na = 1 / (1 + Math.exp(-(nw * x + nb)));
    const nl = (na - t) ** 2;
    const v0 = { x, w, b };
    const F = (at: string, note: string, v: Record<string, number>, g: Record<string, number>, back: boolean, q?: Frame<BpS>["ask"]): Frame<BpS> => ({ at, note, vars: Object.entries(back ? g : v).filter(([k]) => !["x", "w", "b"].includes(k)).map(([k, n]) => [k, short(n, 4)]), s: { v, g, at, back }, ask: q });
    const v3 = { ...v0, z, a, loss };
    return {
      result: [z, a, loss, da, dz, dw, dz, nw, nb],
      frames: [
        F("z", `Forward. The weighted sum: ${w} · ${x} + ${b < 0 ? `(${b})` : b} = **${short(z, 3)}**.`, { ...v0, z }, {}, false),
        F("a", `The sigmoid squeezes it between 0 and 1: **${f3(a)}**.`, { ...v0, z, a }, {}, false),
        F("loss", `The target is ${t}, so the loss is (${f3(a)} − ${t})² = **${f3(loss)}**.`, v3, {}, false),
        F("da", `Backward. If a grew a little, the loss would change by 2 · (${f3(a)} − ${t}) = **${f3(da)}** per unit.`, v3, { da }, true, ask(`The output is ${f3(a)} and the target ${t}. What sign does the slope da have?`, da < 0 ? "Negative" : "Positive", ["Negative", "Positive", "Zero"])),
        F("dz", `Through the sigmoid: multiply by its slope a · (1 − a) = ${f3(a * (1 - a))}. dz = **${short(dz, 4)}**.`, v3, { da, dz }, true),
        F("dw", `Through the multiplication: dz times the input ${x} gives dw = **${short(dw, 4)}**.`, v3, { da, dz, dw }, true, ask("z = w · x + b. What do we multiply dz with to get dw?", "x", ["w", "b", "1"])),
        F("db", `The bias is only added, so its slope is 1: db = dz = **${short(dz, 4)}**.`, v3, { da, dz, dw, db: dz }, true),
        F("upd", `Step against the gradient: w ${w} → **${f3(nw)}**, b ${b} → **${f3(nb)}**. The loss would fall from ${f3(loss)} to ${f3(nl)}.`, v3, { da, dz, dw, db: dz }, true),
      ],
    };
  },
  View: ({ s }) => {
    const node = (k: string, x: number, y: number, label: string, gk?: string) => {
      const on = s.v[k] !== undefined;
      const now = !s.back && s.at === k;
      const gOn = gk && s.g[gk] !== undefined;
      const gNow = s.back && s.at === gk;
      return (
        <g opacity={on ? 1 : 0.25}>
          <rect x={x - 46} y={y - 27} width={92} height={54} rx={14} fill={now ? AMBER : VIOLET} fillOpacity={now ? 0.35 : 0.14} stroke={now ? AMBER : VIOLET} strokeWidth={now ? 3.5 : 2} />
          <T x={x} y={y - 7} a="middle" size={13.5} o={0.8}>
            {label}
          </T>
          <T x={x} y={y + 15} a="middle" size={16} b>
            {on ? short(s.v[k], 3) : ""}
          </T>
          {gOn && (
            <g>
              <rect x={x - 46} y={y + 34} width={92} height={28} rx={8} fill={PINK} fillOpacity={gNow ? 0.45 : 0.18} stroke={gNow ? PINK : "none"} strokeWidth={3} />
              <T x={x} y={y + 53} a="middle" size={14} b>
                {short(s.g[gk], 4)}
              </T>
            </g>
          )}
        </g>
      );
    };
    const ln = (x1: number, y1: number, x2: number, y2: number) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={0.45} strokeWidth={2} />;
    return (
      <svg viewBox="0 0 650 300" className="h-auto w-full">
        <T x={325} y={24} a="middle" size={14.5} b fill={s.back ? PINK : VIOLET}>
          {s.back ? "← backward: slopes in pink" : "forward: values →"}
        </T>
        {ln(106, 62, 194, 146)}
        {ln(106, 156, 194, 150)}
        {ln(106, 250, 194, 156)}
        {ln(286, 150, 344, 150)}
        {ln(436, 150, 504, 150)}
        {node("x", 60, 62, "x")}
        {node("w", 60, 142, "w", "dw")}
        {node("b", 60, 232, "b", "db")}
        {node("z", 240, 150, "z = w·x + b", "dz")}
        {node("a", 390, 150, "a = σ(z)", "da")}
        {node("loss", 550, 150, "loss")}
      </svg>
    );
  },
});

// ---------- k-fold cross-validation ----------
const VALS = [4, 7, 5, 9, 6, 3, 8, 6, 5, 7];
type KfS = { folds: number[][]; f: number; err: number[]; end?: boolean };
export const kfold = define<KfS>({
  id: "k-fold",
  input: "One dataset",
  output: "A score you can trust more",
  use: "Comparing models and settings when data is scarce. For deep networks one validation split is the norm, because training is slow.",
  remember: ["The model is trained k times from scratch.", "Every example is tested exactly once, by a model that never saw it.", "The spread of the k scores says how far to trust their mean."],
  bug: "Scaling or selecting features on all the data before splitting: the test folds leak into the training.",
  defaults: { k: 5 },
  thumb: 0.5,
  controls: [{ kind: "choice", id: "k", label: "k", options: [[2, "2"], [3, "3"], [5, "5"], [10, "10"]] }],
  tries: [
    { label: "The usual k = 5", set: { k: 5 }, look: "Five models, each tested on 2 of the 10 examples." },
    { label: "Leave one out", set: { k: 10 }, look: "k equals the number of examples: the most training data per model, and the most work." },
    { label: "Only 2 folds", set: { k: 2 }, look: "Each model sees half of the data, so the score is usually a little pessimistic." },
  ],
  code: (p) => `import numpy as np

y = np.array([${VALS.join(", ")}])
k = ${p.k}
folds = np.array_split(np.arange(len(y)), k)  #@split

errors = []
for test in folds:
    train = np.setdiff1d(np.arange(len(y)), test)
    guess = y[train].mean()      # the "model"
    mse = np.mean((y[test] - guess) ** 2)  #@fold
    errors.append(mse)
print(round(np.mean(errors), 3), round(np.std(errors), 3))  #@done`,
  check: "np.append(errors, np.mean(errors))",
  run: (p) => {
    const k = num(p, "k");
    const base = Math.floor(10 / k);
    const extra = 10 % k;
    const folds: number[][] = [];
    let at = 0;
    for (let i = 0; i < k; i++) {
      const n = base + (i < extra ? 1 : 0);
      folds.push(Array.from({ length: n }, (_, j) => at + j));
      at += n;
    }
    const err: number[] = [];
    const frames: Frame<KfS>[] = [{ at: "split", note: `Cut the 10 examples into **${k} parts** (folds). In real work, shuffle first and keep groups together.`, vars: [["folds", folds.map((q) => q.length).join(" + ")]], s: { folds, f: -1, err: [] } }];
    folds.forEach((te, f) => {
      const tr = VALS.filter((_, i) => !te.includes(i));
      const g = tr.reduce((a, b) => a + b, 0) / tr.length;
      const m = te.reduce((a, i) => a + (VALS[i] - g) ** 2, 0) / te.length;
      err.push(m);
      frames.push({ at: "fold", note: `Fold ${f + 1} is the test. The model, here simply the mean, learns **${f2(g)}** from the other ${tr.length} and gets a squared error of **${f2(m)}**.`, vars: [["guess", f2(g)], ["mse", f3(m)]], s: { folds, f, err: [...err] }, ask: f === 1 ? ask(`Fold 2 is now the test. On how many examples is the model trained?`, String(tr.length), ["10", String(te.length), String(10 - k)]) : undefined });
    });
    const mean = err.reduce((a, b) => a + b, 0) / k;
    const sd = Math.sqrt(err.reduce((a, b) => a + (b - mean) ** 2, 0) / k);
    frames.push({ at: "done", note: `The mean error is **${f2(mean)}** and its spread ${f2(sd)}. ${sd > mean * 0.4 ? "The folds disagree a lot, so a small difference between two models would mean nothing." : "The folds agree fairly well."}`, vars: [["mean", f3(mean)], ["std", f3(sd)]], s: { folds, f: -1, err, end: true } });
    return { frames, result: [...err, mean] };
  },
  View: ({ s }) => {
    const h = Math.min(44, 240 / s.folds.length);
    const max = Math.max(...s.err, 1);
    return (
      <svg viewBox="0 0 650 300" className="h-auto w-full">
        <T x={84} y={26} size={13.5} b o={0.8}>
          10 examples
        </T>
        <T x={492} y={26} size={13.5} b o={0.8}>
          error
        </T>
        {s.folds.map((te, f) => {
          const done = f < s.err.length;
          const y = 38 + f * h;
          return (
            <g key={f} opacity={done ? 1 : 0.22}>
              <T x={14} y={y + h / 2 + 3} size={13.5} b={f === s.f}>
                round {f + 1}
              </T>
              {VALS.map((v, i) => (
                <g key={i}>
                  <rect x={84 + i * 38} y={y} width={34} height={h - 6} rx={5} fill={te.includes(i) ? AMBER : CYAN} fillOpacity={te.includes(i) ? 0.65 : 0.22} stroke={f === s.f && te.includes(i) ? AMBER : "none"} strokeWidth={3} />
                  <T x={101 + i * 38} y={y + (h - 6) / 2 + 5} a="middle" size={13}>
                    {v}
                  </T>
                </g>
              ))}
              {done && (
                <g>
                  <rect x={492} y={y + 3} width={(s.err[f] / max) * 100} height={h - 12} rx={4} fill={VIOLET} fillOpacity={0.6} />
                  <T x={498 + (s.err[f] / max) * 100} y={y + (h - 6) / 2 + 5} size={13} b>
                    {f2(s.err[f])}
                  </T>
                </g>
              )}
            </g>
          );
        })}
        <rect x={84} y={282} width={14} height={14} rx={3} fill={AMBER} fillOpacity={0.65} />
        <T x={104} y={294} size={13}>test</T>
        <rect x={148} y={282} width={14} height={14} rx={3} fill={CYAN} fillOpacity={0.35} />
        <T x={168} y={294} size={13}>training</T>
        {s.end && (
          <T x={492} y={295} size={15} b>
            mean {f2(s.err.reduce((a, b) => a + b, 0) / s.err.length)}
          </T>
        )}
      </svg>
    );
  },
});

// ---------- k-means ----------
const PTS: [number, number][] = [[1, 1.4], [1.8, 2.4], [2.6, 1.2], [2, 3.2], [7, 1.6], [8, 2.6], [8.6, 1.2], [7.6, 3.4], [4, 7], [5, 8.2], [5.6, 6.8], [4.6, 5.9]];
const SEEDS: Record<string, number[]> = { spread: [0, 5, 9, 11], same: [9, 10, 11, 8] };
type KmS = { c: [number, number][]; lab: number[]; w?: number };
const KC = [VIOLET, CYAN, AMBER, PINK];
export const kmeans = define<KmS>({
  id: "k-means",
  input: "Points without labels, and k",
  output: "k groups",
  use: "Customer groups, reducing the colours of an image, and choosing anchor boxes for YOLOv2 and later versions.",
  remember: ["Two steps in turn: assign, then update. It always stops.", "The result depends on the start, so libraries run it several times.", "You choose k. The elbow of the error curve helps."],
  bug: "Trusting one run: a bad start ends in a bad grouping that looks finished. Use n_init or k-means++.",
  defaults: { k: 3, start: "spread" },
  thumb: 1,
  controls: [
    { kind: "choice", id: "k", label: "k", options: [[2, "2"], [3, "3"], [4, "4"]] },
    { kind: "choice", id: "start", label: "First centres", options: [["spread", "Spread out"], ["same", "All in one group"]] },
  ],
  tries: [
    { label: "Three clear groups", set: { k: 3, start: "spread" }, look: "Two rounds are enough." },
    { label: "A bad start", set: { k: 3, start: "same" }, look: "All centres start in the top group and stay stuck there: the error ends at about 81 instead of 12. This is why libraries run k-means several times." },
    { label: "Too few groups", set: { k: 2, start: "spread" }, look: "Two real groups have to share one centre, which ends up in the empty space between them." },
  ],
  code: (p) => `import numpy as np

X = np.array([${PTS.slice(0, 4).map((q) => `[${q.join(", ")}]`).join(", ")},
              ${PTS.slice(4, 8).map((q) => `[${q.join(", ")}]`).join(", ")},
              ${PTS.slice(8).map((q) => `[${q.join(", ")}]`).join(", ")}])
centres = X[[${SEEDS[p.start].slice(0, num(p, "k")).join(", ")}]]  #@init

while True:
    d = ((X[:, None] - centres) ** 2).sum(axis=2)
    label = d.argmin(axis=1)  #@assign
    new = np.array([X[label == j].mean(axis=0)
                    for j in range(len(centres))])  #@move
    if np.allclose(new, centres):
        break  #@stop
    centres = new
error = d.min(axis=1).sum()
print(label, round(error, 2))`,
  check: "np.concatenate([label, centres.ravel(), [error]])",
  run: (p) => {
    const k = num(p, "k");
    let c = SEEDS[p.start].slice(0, k).map((i) => PTS[i]);
    const frames: Frame<KmS>[] = [{ at: "init", note: `Pick **${k} points** as the first centres. Nobody told the algorithm which points belong together.`, vars: [["k", k]], s: { c, lab: PTS.map(() => -1) } }];
    let lab: number[] = [];
    let err = 0;
    for (let it = 1; it < 12; it++) {
      const d = PTS.map((q) => c.map((m) => (q[0] - m[0]) ** 2 + (q[1] - m[1]) ** 2));
      lab = d.map((r) => r.indexOf(Math.min(...r)));
      err = d.reduce((a, r) => a + Math.min(...r), 0);
      const sizes = c.map((_, j) => lab.filter((l) => l === j).length);
      frames.push({ at: "assign", note: `Round ${it}, assign: every point joins its **nearest centre**. Group sizes: ${sizes.join(", ")}.`, vars: [["label", `[${lab.join(" ")}]`], ["error", f2(err)]], s: { c, lab, w: err }, ask: it === 1 ? ask("Which centre does a point join?", "The nearest one", ["The one with the fewest points", "A random one", "The first one"]) : undefined });
      const nc = c.map((_, j) => {
        const g = PTS.filter((_, i) => lab[i] === j);
        return [g.reduce((a, q) => a + q[0], 0) / g.length, g.reduce((a, q) => a + q[1], 0) / g.length] as [number, number];
      });
      const same = nc.every((q, j) => Math.abs(q[0] - c[j][0]) < 1e-6 && Math.abs(q[1] - c[j][1]) < 1e-6);
      if (same) break;
      c = nc;
      frames.push({ at: "move", note: `Round ${it}, update: every centre moves to the **mean of its points**.`, vars: [["centres", c.map((q) => `(${short(q[0], 1)}, ${short(q[1], 1)})`).join(" ")]], s: { c, lab }, ask: it === 1 ? ask("The points have chosen. Where do the centres go now?", "To the mean of their points", ["To the farthest point", "They stay", "To the middle of the picture"]) : undefined });
    }
    frames.push({ at: "stop", note: `The centres no longer move, so it stops. Sum of squared distances: **${f2(err)}**.`, vars: [["error", f2(err)]], s: { c, lab, w: err } });
    return { frames, result: [...lab, ...c.flat(), err] };
  },
  View: ({ s }) => {
    const X = (v: number) => 30 + v * 58;
    const Y = (v: number) => 284 - v * 30;
    return (
      <svg viewBox="0 0 650 300" className="h-auto w-full">
        <rect x={12} y={12} width={626} height={276} rx={10} fill="currentColor" fillOpacity={0.03} stroke="currentColor" strokeOpacity={0.2} />
        {PTS.map((q, i) => (s.lab[i] >= 0 ? <line key={i} x1={X(q[0])} y1={Y(q[1])} x2={X(s.c[s.lab[i]][0])} y2={Y(s.c[s.lab[i]][1])} stroke={KC[s.lab[i]]} strokeOpacity={0.55} strokeWidth={2} /> : null))}
        {PTS.map((q, i) => (
          <circle key={i} cx={X(q[0])} cy={Y(q[1])} r={9} fill={s.lab[i] < 0 ? "currentColor" : KC[s.lab[i]]} fillOpacity={s.lab[i] < 0 ? 0.35 : 0.9} />
        ))}
        {s.c.map((q, j) => (
          <g key={j} style={{ transform: `translate(${X(q[0])}px, ${Y(q[1])}px)`, transition: "transform 500ms ease" }}>
            <circle r={17} fill={KC[j]} fillOpacity={0.25} stroke={KC[j]} strokeWidth={4} />
            <path d="M-7 0 H7 M0 -7 V7" stroke="currentColor" strokeWidth={3} />
          </g>
        ))}
        {s.w !== undefined && (
          <T x={626} y={36} a="end" size={15} b>
            error {f2(s.w)}
          </T>
        )}
      </svg>
    );
  },
});
