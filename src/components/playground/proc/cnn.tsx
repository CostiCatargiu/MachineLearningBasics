"use client";

import { AMBER, CYAN, Cells, GREEN, Outline, PINK, T, VIOLET, py } from "./kit";
import { ask, define, f2, num, short } from "./types";
import type { Frame } from "./types";

// ---------- convolution ----------
const IMAGES: Record<string, number[][]> = {
  edge: Array.from({ length: 6 }, () => [0, 0, 0, 9, 9, 9]),
  dot: Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => (r === 2 && c === 3 ? 9 : 0))),
  corner: Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => (r >= 3 && c >= 3 ? 9 : 0))),
};
const KERNELS: Record<string, { k: number[][]; div: number }> = {
  vertical: { k: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], div: 1 },
  horizontal: { k: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]], div: 1 },
  blur: { k: [[1, 1, 1], [1, 1, 1], [1, 1, 1]], div: 9 },
  sharpen: { k: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]], div: 1 },
};
type ConvS = { x: number[][]; k: number[][]; div: number; out: (number | null)[][]; i: number; j: number; stride: number; pad: number };

export const conv = define<ConvS>({
  id: "convolution",
  input: "Image and kernel",
  output: "Feature map",
  use: "Every layer of a CNN, every blur, sharpen and edge filter in OpenCV.",
  remember: ["Output size = (n + 2·pad − k) / stride + 1, rounded down.", "The same weights are used at every position, so a filter finds its pattern anywhere.", "Weights that add up to 0 answer only to change; weights that add up to 1 keep the brightness."],
  bug: "Forgetting the padding: without it every 3 × 3 layer shaves one pixel off each side, and the shapes no longer match later.",
  defaults: { image: "edge", kernel: "vertical", pad: 0, stride: 1 },
  controls: [
    { kind: "choice", id: "image", label: "Image", options: [["edge", "Edge"], ["dot", "Bright dot"], ["corner", "Corner"]] },
    { kind: "choice", id: "kernel", label: "Kernel", options: [["vertical", "Vertical edges"], ["horizontal", "Horizontal edges"], ["blur", "Blur"], ["sharpen", "Sharpen"]] },
    { kind: "choice", id: "pad", label: "Padding", options: [[0, "0"], [1, "1"]] },
    { kind: "choice", id: "stride", label: "Stride", options: [[1, "1"], [2, "2"]] },
  ],
  tries: [
    { label: "An edge detector that misses", set: { image: "edge", kernel: "horizontal" }, look: "The image has only a vertical edge, so the horizontal filter answers 0 everywhere." },
    { label: "Blur one bright dot", set: { image: "dot", kernel: "blur" }, look: "The 9 spreads out: nine outputs of 1 replace one bright pixel." },
    { label: "Read the kernel from a dot", set: { image: "dot", kernel: "sharpen", pad: 1 }, look: "A single dot prints a copy of the kernel, times 9. Networks do cross-correlation, so an uneven kernel would come out flipped." },
    { label: "Keep the size with padding", set: { image: "corner", kernel: "vertical", pad: 1 }, look: "Padding 1 with a 3 × 3 kernel keeps 6 × 6. The zeros around the image also create a false edge at the border." },
    { label: "Halve the size with stride", set: { image: "edge", kernel: "vertical", pad: 1, stride: 2 }, look: "Stride 2 gives 3 × 3: this is how CNNs shrink their maps without pooling." },
  ],
  code: (p) => {
    const K = KERNELS[p.kernel];
    return `import numpy as np

image = np.array(
    ${py(IMAGES[p.image])})
kernel = np.array(
    ${py(K.k)})${K.div > 1 ? ` / ${K.div}` : ""}
pad, stride = ${p.pad}, ${p.stride}

x = np.pad(image, pad)  #@pad
k = len(kernel)
n = (len(x) - k) // stride + 1  #@size
out = np.zeros((n, n))
for i in range(n):
    for j in range(n):
        r, c = i * stride, j * stride
        window = x[r:r+k, c:c+k]
        out[i, j] = np.sum(window * kernel)  #@sum
print(out)  #@done`;
  },
  check: "out.ravel()",
  run: (p) => {
    const pad = num(p, "pad");
    const stride = num(p, "stride");
    const img = IMAGES[p.image];
    const { k, div } = KERNELS[p.kernel];
    const N = 6 + 2 * pad;
    const x = Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => img[r - pad]?.[c - pad] ?? 0));
    const n = Math.floor((N - 3) / stride) + 1;
    let out: (number | null)[][] = Array.from({ length: n }, () => Array(n).fill(null));
    const base = { x, k, div, stride, pad };
    const frames: Frame<ConvS>[] = [
      { at: "size", note: `The output will be **${n} × ${n}**: (6 + 2·${pad} − 3) / ${stride} + 1, rounded down.`, vars: [["n", n]], s: { ...base, out, i: -1, j: -1 } },
    ];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        let v = 0;
        const parts: string[] = [];
        for (let a = 0; a < 3; a++)
          for (let b = 0; b < 3; b++) {
            const q = x[i * stride + a][j * stride + b];
            v += q * k[a][b];
            if (q && k[a][b]) parts.push(`${q}·${k[a][b] < 0 ? `(${k[a][b]})` : k[a][b]}`);
          }
        v /= div;
        out = out.map((r, y) => r.map((o, z) => (y === i && z === j ? v : o)));
        const at = i * n + j;
        const sum = parts.length ? parts.join(" + ") : "only zeros";
        frames.push({
          at: "sum",
          note: `Multiply the window with the kernel cell by cell and add: ${div > 1 ? `(${sum}) / 9` : sum} = **${short(v)}**.`,
          vars: [["i, j", `${i}, ${j}`], ["r, c", `${i * stride}, ${j * stride}`], [`out[${i}, ${j}]`, short(v)]],
          s: { ...base, out, i, j },
          ask: at === 1 || at === n + 2 || at === n * n - 2 ? ask(`The window moves to row ${i}, column ${j}. What comes out?`, short(v), [short(-v || 9), short(v + 9), short(v / 3 + 3), "0"], at) : undefined,
        });
      }
    frames.push({ at: "done", note: "The **feature map** is complete. Large values, positive or negative, mark the places where the image looks like the kernel.", s: { ...base, out, i: -1, j: -1 } });
    return { frames, result: out.flat() as number[] };
  },
  View: ({ s }) => {
    const c = s.x.length > 6 ? 30 : 36;
    const n = s.out.length;
    const top = 40;
    const ox = 640 - n * c - 4;
    const max = Math.max(1, ...s.out.flat().map((v) => Math.abs(v ?? 0)));
    const kx = (s.x.length * c + ox) / 2 - 51 + 5;
    return (
      <svg viewBox="0 0 650 290" className="h-auto w-full">
        <Cells g={s.x} x={10} y={top} c={c} title={s.pad ? "Image with padding" : "Image"} cell={(r, q) => ({ fill: "currentColor", k: 0.04 + (s.x[r][q] / 9) * 0.3, dim: s.pad > 0 && (r < 1 || q < 1 || r > 6 || q > 6) })} />
        {s.i >= 0 && <Outline x={10} y={top} c={c} r={s.i * s.stride} q={s.j * s.stride} h={3} w={3} />}
        <Cells g={s.k} x={kx} y={top + 34} c={34} title={s.div > 1 ? "Kernel, / 9" : "Kernel"} cell={(r, q) => ({ fill: s.k[r][q] < 0 ? PINK : VIOLET, k: s.k[r][q] ? 0.28 : 0.05 })} />
        <T x={kx + 51} y={top + 162} a="middle" size={13} o={0.7}>
          multiply, then add
        </T>
        <Cells
          g={s.out}
          x={ox}
          y={top}
          c={c}
          title={`Output ${n} × ${n}`}
          fmt={(v) => short(v, 1)}
          cell={(r, q) => {
            const v = s.out[r][q];
            return { fill: (v ?? 0) < 0 ? PINK : CYAN, k: v ? 0.12 + (Math.abs(v) / max) * 0.5 : 0.05, ring: r === s.i && q === s.j ? AMBER : undefined };
          }}
        />
      </svg>
    );
  },
});

// ---------- pooling ----------
const MAPS: Record<string, number[][]> = {
  lesson: [[1, 3, 2, 0], [4, 6, 1, 1], [0, 2, 5, 7], [1, 1, 3, 8]],
  shifted: [[0, 1, 3, 2], [1, 4, 6, 1], [7, 0, 2, 5], [8, 1, 1, 3]],
  one: [[0, 0, 0, 0], [0, 0, 8, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
};
type PoolS = { x: number[][]; out: (number | null)[][]; i: number; j: number; stride: number; op: string };
export const pool = define<PoolS>({
  id: "pooling",
  input: "Feature map 4 × 4",
  output: "Smaller map",
  use: "Between the convolution blocks of a CNN, and as global average pooling just before the classifier.",
  remember: ["Pooling has no weights: there is nothing to learn.", "It works on each channel separately, so the number of channels stays the same.", "A 2 × 2 pool with stride 2 keeps a quarter of the numbers."],
  bug: "Pooling too early on images with small objects: after three pools an 8-pixel object is a single cell.",
  defaults: { map: "lesson", op: "max", stride: 2 },
  controls: [
    { kind: "choice", id: "map", label: "Feature map", options: [["lesson", "Lesson 14"], ["shifted", "Shifted by 1 pixel"], ["one", "One strong value"]] },
    { kind: "choice", id: "op", label: "Keep the", options: [["max", "Maximum"], ["mean", "Average"]] },
    { kind: "choice", id: "stride", label: "Stride", options: [[2, "2"], [1, "1"]] },
  ],
  tries: [
    { label: "Does a small shift matter?", set: { map: "shifted" }, look: "The input moved one pixel to the right and all four outputs changed, because the strong values crossed into the next window. Pooling only absorbs shifts that stay inside a window." },
    { label: "Average dilutes a strong signal", set: { map: "one", op: "mean" }, look: "The 8 becomes 2. Max pooling would keep the 8, which is why detectors of rare patterns prefer it." },
    { label: "Overlapping windows", set: { map: "lesson", stride: 1 }, look: "With stride 1 the 6 wins in four neighbouring windows." },
  ],
  code: (p) => `import numpy as np

x = np.array(
    ${py(MAPS[p.map])})
size, stride = 2, ${p.stride}

n = (len(x) - size) // stride + 1  #@size
out = np.zeros((n, n))
for i in range(n):
    for j in range(n):
        r, c = i * stride, j * stride
        window = x[r:r+size, c:c+size]
        out[i, j] = window.${p.op}()  #@pool
print(out)  #@done`,
  check: "out.ravel()",
  run: (p) => {
    const x = MAPS[p.map];
    const stride = num(p, "stride");
    const n = Math.floor((4 - 2) / stride) + 1;
    let out: (number | null)[][] = Array.from({ length: n }, () => Array(n).fill(null));
    const base = { x, stride, op: String(p.op) };
    const frames: Frame<PoolS>[] = [{ at: "size", note: `A 2 × 2 window with stride ${stride} fits **${n} × ${n}** times.`, vars: [["n", n]], s: { ...base, out, i: -1, j: -1 } }];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const w = [0, 1].flatMap((a) => [0, 1].map((b) => x[i * stride + a][j * stride + b]));
        const mx = Math.max(...w);
        const mean = w.reduce((a, b) => a + b, 0) / 4;
        const v = p.op === "max" ? mx : mean;
        out = out.map((r, y) => r.map((o, z) => (y === i && z === j ? v : o)));
        frames.push({
          at: "pool",
          note: p.op === "max" ? `The largest of ${w.join(", ")} is **${v}**. The other three are thrown away.` : `The mean of ${w.join(", ")} is (${w.join(" + ")}) / 4 = **${short(v)}**.`,
          vars: [["window", `[${w.join(" ")}]`], [`out[${i}, ${j}]`, short(v)]],
          s: { ...base, out, i, j },
          ask: mx === Math.min(...w) ? undefined : ask(`The window holds ${w.join(", ")}. What does ${p.op === "max" ? "max" : "average"} pooling keep?`, short(v), [short(mean), short(mx), short(w[0]), short(Math.min(...w)), short(w.reduce((a, b) => a + b, 0))], i * n + j),
        });
      }
    frames.push({ at: "done", note: `${n * n} numbers are left of 16. The map is coarser, and each number now speaks for a larger part of the image.`, s: { ...base, out, i: -1, j: -1 } });
    return { frames, result: out.flat() as number[] };
  },
  View: ({ s }) => {
    const n = s.out.length;
    const best = s.i >= 0 && s.op === "max" ? Math.max(...[0, 1].flatMap((a) => [0, 1].map((b) => s.x[s.i * s.stride + a][s.j * s.stride + b]))) : null;
    const inside = (r: number, q: number) => s.i >= 0 && r >= s.i * s.stride && r < s.i * s.stride + 2 && q >= s.j * s.stride && q < s.j * s.stride + 2;
    return (
      <svg viewBox="0 0 650 290" className="h-auto w-full">
        <Cells g={s.x} x={60} y={42} c={56} title="Feature map" cell={(r, q) => ({ fill: VIOLET, k: 0.05 + s.x[r][q] * 0.05, ring: inside(r, q) && s.x[r][q] === best ? GREEN : undefined })} />
        {s.i >= 0 && <Outline x={60} y={42} c={56} r={s.i * s.stride} q={s.j * s.stride} h={2} w={2} />}
        <path d="M312 152 h54 m-10 -8 l10 8 l-10 8" fill="none" stroke="currentColor" strokeWidth={2.5} opacity={0.6} />
        <Cells g={s.out} x={400} y={152 - n * 28} c={56} title={`Output ${n} × ${n}`} fmt={(v) => short(v)} cell={(r, q) => ({ fill: CYAN, k: s.out[r][q] === null ? 0.04 : 0.1 + (s.out[r][q] ?? 0) * 0.05, ring: r === s.i && q === s.j ? AMBER : undefined })} />
      </svg>
    );
  },
});

// ---------- batch normalization ----------
const BATCHES: Record<string, number[]> = { shifted: [12, 15, 9, 18, 14, 10], tiny: [0.1, 0.3, 0.2, 0.5, 0.4, 0.3], outlier: [2, 3, 1, 2, 3, 25] };
type BnS = { v: number[]; stage: number; mean?: number; sd?: number };
export const bnorm = define<BnS>({
  id: "batch-norm",
  input: "One channel, 6 images",
  output: "Values on a common scale",
  use: "After the convolutions of ResNet, YOLO and most CNNs. The same first two lines standardize the features of a table.",
  remember: ["Training uses the mean and spread of the batch; prediction uses running averages kept from training.", "γ and β are learned, so the network can undo the normalization if that helps.", "Very small batches give noisy statistics."],
  bug: "Forgetting model.eval() in PyTorch: the layer keeps using the statistics of the test batch, and results change with the batch size.",
  defaults: { batch: "shifted", gamma: 1, beta: 0 },
  live: true,
  controls: [
    { kind: "choice", id: "batch", label: "Batch", options: [["shifted", "Large values"], ["tiny", "Tiny values"], ["outlier", "One outlier"]] },
    { kind: "range", id: "gamma", label: "Scale γ", min: 0.5, max: 3, step: 0.5 },
    { kind: "range", id: "beta", label: "Shift β", min: -2, max: 2, step: 0.5 },
  ],
  tries: [
    { label: "Tiny inputs, same result", set: { batch: "tiny" }, look: "Values around 0.3 end up on the same scale as values around 13. The next layer sees no difference." },
    { label: "An outlier squeezes the rest", set: { batch: "outlier" }, look: "One value of 25 raises the spread, so the five normal values are pressed together near −0.4." },
    { label: "The network rescales", set: { batch: "shifted", gamma: 2, beta: 1 }, look: "With γ = 2 and β = 1 the output has mean 1 and spread 2: a choice the network learned." },
  ],
  code: (p) => `import numpy as np

x = np.array([${BATCHES[p.batch].join(", ")}])
gamma, beta = ${p.gamma}, ${p.beta}   # learned

mean = x.mean()  #@mean
var = x.var()  #@var
z = (x - mean) / np.sqrt(var + 1e-5)  #@norm
y = gamma * z + beta  #@scale
print(y.round(2))`,
  check: "y",
  run: (p) => {
    const x = BATCHES[p.batch];
    const g = num(p, "gamma");
    const b = num(p, "beta");
    const mean = x.reduce((a, v) => a + v, 0) / x.length;
    const va = x.reduce((a, v) => a + (v - mean) ** 2, 0) / x.length;
    const sd = Math.sqrt(va + 1e-5);
    const z = x.map((v) => (v - mean) / sd);
    const y = z.map((v) => g * v + b);
    return {
      result: y,
      frames: [
        { at: "mean", note: `One channel for a batch of six images. Their mean is **${f2(mean)}**.`, vars: [["mean", f2(mean)]], s: { v: x, stage: 0, mean } },
        { at: "var", note: `The variance is the mean squared distance from it: ${f2(va)}. Its square root, the spread, is **${f2(Math.sqrt(va))}**.`, vars: [["mean", f2(mean)], ["var", f2(va)]], s: { v: x, stage: 1, mean, sd } },
        {
          at: "norm",
          note: "Subtract the mean, divide by the spread. Now the values have **mean 0 and spread 1**, whatever scale they came from.",
          vars: [["z", `[${z.map((v) => f2(v)).join(" ")}]`]],
          s: { v: z, stage: 2, mean: 0, sd: 1 },
          ask: ask("After subtracting the mean and dividing by the spread, what are the new mean and spread?", "0 and 1", ["1 and 0", `${f2(mean)} and 1`, "0 and 0.5"]),
        },
        { at: "scale", note: `Multiply by γ = ${g} and add β = ${b}. ${g === 1 && b === 0 ? "With 1 and 0 nothing changes; training will move them." : `The mean is now ${b} and the spread ${g}.`}`, vars: [["y", `[${y.map((v) => f2(v)).join(" ")}]`]], s: { v: y, stage: 3, mean: b, sd: g } },
      ],
    };
  },
  View: ({ s }) => {
    const raw = s.stage < 2;
    const lo = raw ? Math.min(0, ...s.v) : -8;
    const hi = raw ? Math.max(...s.v) * 1.1 : 8;
    const X = (v: number) => 40 + ((v - lo) / (hi - lo)) * 570;
    return (
      <svg viewBox="0 0 650 270" className="h-auto w-full">
        <T x={40} y={32} b size={15}>
          {["The activations of one channel", "Their spread around the mean", "Normalized: mean 0, spread 1", "Output: γ · z + β"][s.stage]}
        </T>
        {s.sd !== undefined && s.mean !== undefined && <rect x={X(s.mean - s.sd)} y={70} width={X(s.mean + s.sd) - X(s.mean - s.sd)} height={120} rx={8} fill={VIOLET} fillOpacity={0.14} />}
        <line x1={40} x2={610} y1={190} y2={190} stroke="currentColor" strokeOpacity={0.5} />
        {Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * i) / 4).map((v) => (
          <T key={v} x={X(v)} y={210} a="middle" size={13} o={0.65}>
            {short(v, 1)}
          </T>
        ))}
        {s.mean !== undefined && (
          <g>
            <line x1={X(s.mean)} x2={X(s.mean)} y1={58} y2={190} stroke={AMBER} strokeWidth={3} />
            <T x={X(s.mean) + 6} y={62} size={13.5} b fill={AMBER}>
              mean {short(s.mean)}
            </T>
          </g>
        )}
        {s.v.map((v, i) => (
          <g key={i}>
            <line x1={X(v)} x2={X(v)} y1={176 - (i % 3) * 32} y2={190} stroke={CYAN} strokeOpacity={0.5} />
            <circle cx={X(v)} cy={176 - (i % 3) * 32} r={10} fill={CYAN} fillOpacity={0.85} />
          </g>
        ))}
        {s.sd !== undefined && (
          <T x={325} y={246} a="middle" size={13.5} o={0.75}>
            violet band: one spread on each side of the mean
          </T>
        )}
      </svg>
    );
  },
});
