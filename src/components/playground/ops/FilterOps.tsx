"use client";

import { useMemo, useState } from "react";
import { ImgCanvas } from "../../demos/opencv/ImgCanvas";
import { Arithmetic, Controls, EditedBadge, GridBox, GridTools, ImagePair, KernelBadge, KernelBox, NumGrid, OUT, OpView, Segmented, StepControls, Verdict, WIN, useGridEdit, useKernelEdit, useStepper } from "./ui";
import { KERNELS, MEDIAN_SPECK, RUNNING, SPECK, dotText, fmt, kernOf, kernelById, windowAt } from "./grid";
import type { Grid, Kern, KernelId } from "./grid";
import { PY_HEAD, npArray, npKernel } from "./code";
import { SourcePicker, useSource } from "./source";
import { JobView, useOpsJob } from "./useOpsJob";

const sum = (g: Grid) => g.flat().reduce((a, b) => a + b, 0);

/** The 3 x 3 window of a 5 x 5 grid at inner position i (0..8), as in the lesson's worked examples. */
const innerWin = (g: Grid, i: number) => windowAt(g, Math.floor(i / 3), i % 3, 3);

// ---------- kernels ----------

type FilterExample = "running" | "speck";

const CUSTOM = { id: "custom" as const, label: "Your kernel", num: [[0, -1, 0], [-1, 4, -1], [0, -1, 0]], div: 1, about: "Click any of the 9 numbers to change it, and set a divisor." };

function filterCode(g: Grid, k: Kern) {
  return `${PY_HEAD}
${npArray("image", g)}
${npKernel("K", k)}
out = np.zeros((3, 3))                      # only the 9 inner pixels get a full window
for i in range(3):
    for j in range(3):
        out[i, j] = (image[i:i + 3, j:j + 3] * K).sum()
show(out)
print("sum of the kernel:", round(K.sum(), 3))`;
}

export function FilterOp({ choice, pos }: { choice?: string; pos?: number }) {
  const initial = (KERNELS.some((k) => k.id === choice) || choice === "custom" ? choice : "box") as KernelId;
  const [kid, setKid] = useState<KernelId>(initial);
  const [example, setExample] = useState<FilterExample>("running");
  const [passes, setPasses] = useState<1 | 3 | 6>(1);
  const kbase = kid === "custom" ? CUSTOM : kernelById(kid);
  const ker = useKernelEdit(kernOf(kbase));
  const kdef = { ...kbase, num: ker.k.num, div: ker.k.div, label: ker.edited ? "Your kernel" : kbase.label, about: ker.edited ? "Your own numbers." : kbase.about };
  const inp = useGridEdit(example === "running" ? RUNNING : SPECK, { min: 0, max: 255, randMax: example === "running" ? 9 : 255 });
  const g = inp.g;
  const lessonNumbers = !inp.edited && !ker.edited;
  const st = useStepper(9, pos ?? 4);
  const win = innerWin(g, st.i);
  const cur = dotText(win, kdef.num, kdef.div);
  const out: Grid = Array.from({ length: 3 }, (_, i) => Array.from({ length: 3 }, (_, j) => dotText(windowAt(g, i, j, 3), kdef.num, kdef.div).value));
  const shown = out.map((r, i) => r.map((v, j) => (i * 3 + j <= st.i ? v : null)));
  const ksum = sum(kdef.num) / kdef.div;
  const signed = Math.abs(ksum) < 1e-9;
  const wy = Math.floor(st.i / 3);
  const wx = st.i % 3;

  const src = useSource("portrait");
  const isBlur = ksum > 0.999 && ksum < 1.001 && kdef.num.flat().every((v) => v >= 0);
  const job = useOpsJob({ op: "kernels", src: src.src, k: kdef.num.flat().map((v) => v / kdef.div), passes: isBlur ? passes : 1, signed });

  return (
    <OpView
      title="filters are kernels"
      idea={
        <>
          <p>The same multiply-and-add with different numbers blurs, sharpens or finds edges. Read the sum of the kernel first: a sum of 1 keeps the brightness of flat areas, a sum of 0 turns flat areas into 0 and only shows changes.</p>
          <p className="text-foreground/75">{kdef.about}</p>
        </>
      }
      formula={`\\text{sum of the kernel} = ${fmt(ksum, 3)} \\;\\Rightarrow\\; ${signed ? "\\text{flat areas become } 0" : Math.abs(ksum - 1) < 1e-9 ? "\\text{flat areas keep their value}" : `\\text{flat areas are multiplied by } ${fmt(ksum, 3)}`}`}
      lessons={[
        { slug: "filters-and-features", anchor: "how-a-filter-changes-a-pixel", section: "How a filter changes a pixel" },
        { slug: "filters-and-features", anchor: "blur-sharpen-and-edges", section: "Blur, sharpen and edges" },
      ]}
      code={`import cv2, numpy as np\nK = np.array(${JSON.stringify(kdef.num)}, np.float32) / ${kdef.div}\nout = cv2.filter2D(gray, cv2.CV_32F, K)   # correlation, mirrored border\n# blur: cv2.blur(gray, (3, 3)), cv2.GaussianBlur(gray, (3, 3), 0)\n# edges: cv2.Sobel(gray, cv2.CV_32F, 1, 0), cv2.Laplacian(gray, cv2.CV_32F)`}
      tryThis={<>Step to the centre of the running example with the box blur: 45 / 9 = 5. Switch to Sharpen: the 9 next to the edge becomes 27 (with the lesson&apos;s example). Then click the kernel&apos;s numbers to make your own kernel that adds up to 0, and check that the flat corners give 0.</>}
      live={{
        numpy: filterCode(g, ker.k),
        real: `import cv2, numpy as np\ngray = cv2.cvtColor(cv2.imread("portrait.jpg"), cv2.COLOR_BGR2GRAY)\n${npKernel("K", ker.k).replace("dtype=float", "dtype=np.float32")}\nout = gray.astype(np.float32)\nfor _ in range(${isBlur ? passes : 1}):\n    out = cv2.filter2D(out, cv2.CV_32F, K)   # correlation, mirrored border`,
      }}
      numbers={
        <div className="space-y-3">
          <Controls>
            <Segmented
              label="Kernel"
              value={kid}
              options={[...KERNELS.filter((k) => k.id !== "vedge").map((k) => [k.id, k.label] as const), ["custom", "Your own"] as const]}
              onChange={(v) => {
                setKid(v);
                ker.reset();
              }}
              data="filter-kernel"
            />
          </Controls>
          <Controls>
            <Segmented
              label="Example"
              value={example}
              options={[["running", "Running example (lesson 13)"], ["speck", "Speck of 190 (lesson 12)"]] as const}
              onChange={(v) => {
                setExample(v);
                inp.reset();
              }}
              data="filter-example"
            />
          </Controls>
          <p className="text-xs text-foreground/70">As in the lesson, only the 9 inner pixels get a full window, so the output is 3 × 3. Click any number of the input or the kernel to change it.</p>
          <StepControls st={st} />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>Input 5 × 5<EditedBadge on={inp.edited} /></>}>
              <NumGrid grid={g} label="Input" range={[0, Math.max(1, ...g.flat())]} cell={(y, x) => (y >= wy && y < wy + 3 && x >= wx && x < wx + 3 ? { ring: WIN } : undefined)} edit={inp.edit} data="filter-input" />
              <GridTools e={inp} label="input" data="filter-input" />
            </GridBox>
            <KernelBox title={`Kernel (sum ${fmt(ksum, 3)})`} e={ker} data="filter-kernel" />
            <GridBox title="Output 3 × 3">
              <NumGrid grid={shown} label="Output" shade={signed ? "signed" : "gray"} range={signed ? undefined : [0, Math.max(1, ...g.flat())]} cell={(y, x) => (y === wy && x === wx ? { ring: OUT, bold: true } : undefined)} data="filter-output" />
            </GridBox>
          </div>
          <Arithmetic>
            <span className="text-foreground/65">Output ({wy + 1}, {wx + 1}) = </span>
            <span data-filter-text>{cur.text}</span>
          </Arithmetic>
          {!lessonNumbers && st.i === 8 && (
            <Verdict tone="info" title="Your numbers.">
              <span data-filter-verdict>{filterVerdict(g, out, ksum)}</span>
            </Verdict>
          )}
          {lessonNumbers && example === "running" && kid === "box" && st.i === 8 && (
            <Verdict tone="info" title="The jump became a ramp.">
              The top row of the input jumps from 0 to 9. The top row of the output reads 1, 4, 7.
            </Verdict>
          )}
          {lessonNumbers && example === "speck" && kid === "box" && st.i === 4 && (
            <Verdict tone="good" title="110, as in lesson 12.">
              (8 · 100 + 190) / 9 = 990 / 9 = 110.
            </Verdict>
          )}
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={src} />
          {isBlur && <Segmented label="Apply it" value={String(passes) as "1" | "3" | "6"} options={[["1", "once"], ["3", "3 times"], ["6", "6 times"]] as const} onChange={(v) => setPasses(Number(v) as 1 | 3 | 6)} data="filter-passes" />}
          <JobView state={job} aspect={src.aspect}>
            {(d) => (
              <ImagePair
                input={d.input}
                output={d.out}
                outLabel={kdef.label}
                middle={<KernelBadge k={kdef.num} div={kdef.div} />}
                note={signed ? "The kernel adds up to 0: cyan is positive, pink negative, black is 0, so flat areas turn black." : "On a 220-pixel image a 3 × 3 kernel changes little; apply a blur several times to see it spread."}
              />
            )}
          </JobView>
        </div>
      }
    />
  );
}

/** A sentence about the output, true for any numbers: the range, and what happened to flat windows. */
function filterVerdict(g: Grid, out: Grid, ksum: number): string {
  const vals = out.flat();
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const flat: { i: number; v: number; out: number }[] = [];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const w = windowAt(g, i, j, 3).flat();
      if (w.every((v) => v === w[0])) flat.push({ i, v: w[0], out: out[i][j] });
    }
  const range = `The output goes from ${fmt(lo)} to ${fmt(hi)}.`;
  if (!flat.length) return `${range} No window is flat (all 9 pixels equal), so every output also depends on the differences between pixels.`;
  const f = flat[0];
  const count = flat.length === 1 ? "One window is flat" : `${flat.length} windows are flat`;
  return `${range} ${count}: a window of ${fmt(f.v)}s gives ${fmt(f.v)} · ${fmt(ksum, 3)} = ${fmt(f.out)}, the pixel times the sum of the kernel.`;
}

// ---------- gradient strength and direction ----------

const SX: Grid = [
  [-1, 0, 1],
  [-2, 0, 2],
  [-1, 0, 1],
];
const SY: Grid = [
  [-1, -2, -1],
  [0, 0, 0],
  [1, 2, 1],
];

const SXK: Kern = { num: SX, div: 1 };
const SYK: Kern = { num: SY, div: 1 };

function gradientCode(g: Grid, kx: Kern, ky: Kern) {
  return `${PY_HEAD}
${npArray("image", g)}
${npKernel("Kx", kx)}
${npKernel("Ky", ky)}
gx, gy = np.zeros((3, 3)), np.zeros((3, 3))
for i in range(3):
    for j in range(3):
        w = image[i:i + 3, j:j + 3]
        gx[i, j], gy[i, j] = (w * Kx).sum(), (w * Ky).sum()
G = np.hypot(gx, gy)                                  # strength
theta = np.degrees(np.arctan2(gy, gx))                # direction
print("Gx"); show(gx)
print("Gy"); show(gy)
print("G"); show(G, 1)`;
}

export function GradientOp({ pos }: { pos?: number }) {
  const st = useStepper(9, pos ?? 1);
  const inp = useGridEdit(RUNNING, { min: 0, max: 255, randMax: 9 });
  const kxe = useKernelEdit(SXK);
  const kye = useKernelEdit(SYK);
  const img = inp.g;
  const KX = kxe.k;
  const KY = kye.k;
  const wy = Math.floor(st.i / 3);
  const wx = st.i % 3;
  const win = innerWin(img, st.i);
  const gx = dotText(win, KX.num, KX.div);
  const gy = dotText(win, KY.num, KY.div);
  const G = Math.hypot(gx.value, gy.value);
  const theta = (Math.atan2(gy.value, gx.value) * 180) / Math.PI;
  const all = Array.from({ length: 9 }, (_, i) => {
    const w = innerWin(img, i);
    const a = dotText(w, KX.num, KX.div).value;
    const b = dotText(w, KY.num, KY.div).value;
    return { gx: a, gy: b, g: Math.hypot(a, b) };
  });
  const grid = (f: (v: { gx: number; gy: number; g: number }) => number) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i * 3 + j <= st.i ? f(all[i * 3 + j]) : null)));
  const ring = (y: number, x: number) => (y === wy && x === wx ? { ring: OUT, bold: true } : undefined);
  const gMax = Math.max(1, ...all.map((v) => v.g));
  const kEdited = kxe.edited || kye.edited;

  const [view, setView] = useState<"mag" | "dir" | "gx" | "gy">("mag");
  const src = useSource("street");
  const job = useOpsJob({ op: "gradient", src: src.src, view, ...(kEdited ? { kx: KX.num.flat().map((v) => v / KX.div), ky: KY.num.flat().map((v) => v / KY.div) } : {}) });
  const strongest = all.reduce((b, v, i) => (v.g > all[b].g + 1e-9 ? i : b), 0);

  return (
    <OpView
      title="gradient strength and direction"
      idea={<p>Sobel x measures how fast the brightness grows to the right, Sobel y how fast it grows downwards. Together they form an arrow: its length is the edge strength, its angle the direction in which the image gets brighter. Edges run at right angles to the arrow.</p>}
      formula={"G = \\sqrt{G_x^2 + G_y^2}, \\qquad \\theta = \\operatorname{atan2}(G_y, G_x)"}
      lessons={[{ slug: "filters-and-features", anchor: "sobel-how-fast-the-brightness-changes", section: "Sobel: how fast the brightness changes" }]}
      code={"import cv2, numpy as np\ngx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)\ngy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)\nmag, ang = cv2.cartToPolar(gx, gy, angleInDegrees=True)"}
      tryThis={<>Step along the middle row: Sobel x gives 36 on the vertical edge (with the lesson&apos;s example). At the step of the edge, Sobel y is not 0, so the arrow tilts. On the image, choose Direction: the colour shows the angle. Click a number of the input or of a kernel to change it.</>}
      live={{
        numpy: gradientCode(img, KX, KY),
        real: kEdited
          ? `import cv2, numpy as np\ngray = cv2.cvtColor(cv2.imread("street.jpg"), cv2.COLOR_BGR2GRAY).astype(np.float32)\n${npKernel("Kx", KX).replace("dtype=float", "dtype=np.float32")}\n${npKernel("Ky", KY).replace("dtype=float", "dtype=np.float32")}\ngx = cv2.filter2D(gray, cv2.CV_32F, Kx)\ngy = cv2.filter2D(gray, cv2.CV_32F, Ky)\nmag, ang = cv2.cartToPolar(gx, gy, angleInDegrees=True)`
          : "import cv2\ngx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)\ngy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)\nmag, ang = cv2.cartToPolar(gx, gy, angleInDegrees=True)",
      }}
      numbers={
        <div className="space-y-3">
          <StepControls st={st} />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>{inp.edited ? "Your input" : "Running example"}<EditedBadge on={inp.edited} /></>}>
              <NumGrid grid={img} label="Input" range={[0, Math.max(1, ...img.flat())]} cell={(y, x) => (y >= wy && y < wy + 3 && x >= wx && x < wx + 3 ? { ring: WIN } : undefined)} edit={inp.edit} data="grad-input" />
              <GridTools e={inp} label="input" data="grad-input" />
            </GridBox>
            <KernelBox title="Kernel for Gx" e={kxe} data="grad-kx" size="sm" divisor={false} sum={false} />
            <KernelBox title="Kernel for Gy" e={kye} data="grad-ky" size="sm" divisor={false} sum={false} />
            <GridBox title="Gx">
              <NumGrid grid={grid((v) => v.gx)} label="Sobel x" shade="signed" cell={ring} data="grad-gx" />
            </GridBox>
            <GridBox title="Gy">
              <NumGrid grid={grid((v) => v.gy)} label="Sobel y" shade="signed" cell={ring} data="grad-gy" />
            </GridBox>
            <GridBox title="Strength G">
              <NumGrid grid={grid((v) => v.g)} label="Strength" range={[0, inp.edited || kEdited ? gMax : 51]} cell={ring} digits={1} data="grad-mag" />
            </GridBox>
            <Arrow gx={gx.value} gy={gy.value} />
          </div>
          <Arithmetic>
            <div>Gx = {gx.text}</div>
            <div>Gy = {gy.text}</div>
            <div data-grad-g>
              G = √({fmt(gx.value)}² + {fmt(gy.value)}²) = {fmt(G)}, θ = atan2({fmt(gy.value)}, {fmt(gx.value)}) = {G === 0 ? "undefined (flat)" : `${fmt(theta, 1)}°`}
            </div>
          </Arithmetic>
          {(inp.edited || kEdited) && st.i === 8 && (
            <Verdict tone="info" title="Your numbers.">
              <span data-grad-verdict>
                {all[strongest].g === 0
                  ? "Every window gives Gx = 0 and Gy = 0: the kernels see no change anywhere."
                  : `The strongest change is at row ${Math.floor(strongest / 3) + 1}, column ${(strongest % 3) + 1}: G = ${fmt(all[strongest].g, 1)}, pointing at ${fmt((Math.atan2(all[strongest].gy, all[strongest].gx) * 180) / Math.PI, 1)}°. ${all.filter((v) => v.g === 0).length} of 9 windows give G = 0.`}
              </span>
            </Verdict>
          )}
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={src} />
          <Segmented label="Show" value={view} options={[["mag", "Strength"], ["dir", "Direction"], ["gx", "Gx"], ["gy", "Gy"]] as const} onChange={setView} data="grad-view" />
          <JobView state={job} aspect={src.aspect}>
            {(d) => <ImagePair input={d.input} output={d.out} outLabel={view === "mag" ? "Gradient strength" : view === "dir" ? "Direction as colour, strength as brightness" : view === "gx" ? "Sobel x (signed)" : "Sobel y (signed)"} />}
          </JobView>
        </div>
      }
    />
  );
}

function Arrow({ gx, gy }: { gx: number; gy: number }) {
  const g = Math.hypot(gx, gy);
  const L = g > 0 ? 30 : 0;
  const x2 = 40 + (g > 0 ? (gx / g) * L : 0);
  const y2 = 40 + (g > 0 ? (gy / g) * L : 0);
  return (
    <GridBox title="The arrow (Gx, Gy)">
      <svg viewBox="0 0 80 80" className="h-20 w-20" role="img" aria-label="Gradient arrow">
        <rect x={1} y={1} width={78} height={78} rx={6} fill="none" stroke="currentColor" strokeOpacity={0.3} />
        {g > 0 ? (
          <>
            <line x1={40} y1={40} x2={x2} y2={y2} stroke={WIN} strokeWidth={3} />
            <circle cx={x2} cy={y2} r={4} fill={WIN} />
          </>
        ) : (
          <text x={40} y={44} textAnchor="middle" fontSize={10} fill="currentColor">
            flat
          </text>
        )}
        <circle cx={40} cy={40} r={2.5} fill="currentColor" />
      </svg>
    </GridBox>
  );
}

// ---------- median ----------

export function MedianOp({ choice, pos }: { choice?: string; pos?: number }) {
  const [example, setExample] = useState<"speck" | "edge">(choice === "edge" ? "edge" : "speck");
  const inp = useGridEdit(example === "speck" ? MEDIAN_SPECK : RUNNING, { min: 0, max: 255, randMax: 9 });
  const g = inp.g;
  const hiV = Math.max(9, ...g.flat());
  const st = useStepper(9, pos ?? 4);
  const wy = Math.floor(st.i / 3);
  const wx = st.i % 3;
  const win = innerWin(g, st.i);
  const vals = win.flat();
  const sorted = [...vals].sort((a, b) => a - b);
  const median = sorted[4];
  const mean = vals.reduce((a, b) => a + b, 0) / 9;
  const med: Grid = useMemo(() => [0, 1, 2].map((i) => [0, 1, 2].map((j) => [...windowAt(g, i, j, 3).flat()].sort((a, b) => a - b)[4])), [g]);
  const avg: Grid = useMemo(() => [0, 1, 2].map((i) => [0, 1, 2].map((j) => windowAt(g, i, j, 3).flat().reduce((a, b) => a + b, 0) / 9)), [g]);
  const show = (G: Grid) => G.map((r, i) => r.map((v, j) => (i * 3 + j <= st.i ? v : null)));
  const ring = (y: number, x: number) => (y === wy && x === wx ? { ring: OUT, bold: true } : undefined);

  const [amount, setAmount] = useState<"4" | "10" | "20">("10");
  const src = useSource("portrait");
  const job = useOpsJob({ op: "median", src: src.src, amount: Number(amount) });

  return (
    <OpView
      title="the median filter"
      idea={
        <>
          <p>The median sorts the 9 values of the window and keeps the middle one, the 5th. It does not multiply and add, so no kernel can compute it: it is not a convolution.</p>
          <p>One outlier lands at the end of the sorted list and never reaches the middle. The mean, what a box blur computes, lets it pull every window that holds it.</p>
        </>
      }
      formula={"\\text{median} = \\text{sort}(w_1, \\dots, w_9)[5], \\qquad \\text{mean} = \\tfrac{1}{9}\\sum_{i=1}^{9} w_i"}
      lessons={[{ slug: "filters-and-features", anchor: "mean-or-median", section: "Mean or median?" }]}
      code={"import cv2\nclean = cv2.medianBlur(noisy, 3)      # sort each 3x3 window, keep the 5th\nsoft = cv2.blur(noisy, (3, 3))         # the mean, for comparison\n# NumPy: np.median(window)"}
      tryThis={<>Step to the centre of the speck: the median is exactly 2, the mean 25 / 9 ≈ 2.78 (with the lesson&apos;s example). Switch to the edge example: the median keeps the edge, the mean turns it into a ramp. Click a number of the input to add your own speck.</>}
      live={{
        numpy: `${PY_HEAD}\n${npArray("image", g)}\nmed, mean = np.zeros((3, 3)), np.zeros((3, 3))\nfor i in range(3):\n    for j in range(3):\n        w = image[i:i + 3, j:j + 3]\n        med[i, j] = np.median(w)            # sort the 9 values, keep the 5th\n        mean[i, j] = w.mean()               # what a box blur gives\nprint("median"); show(med)\nprint("mean"); show(mean)`,
        real: `import cv2\nclean = cv2.medianBlur(noisy, 3)      # sort each 3x3 window, keep the 5th\nsoft = cv2.blur(noisy, (3, 3))         # the mean, for comparison`,
      }}
      numbers={
        <div className="space-y-3">
          <Segmented
            label="Example"
            value={example}
            options={[["speck", "Eight 2s and a speck of 9"], ["edge", "Running example (an edge)"]] as const}
            onChange={(v) => {
              setExample(v);
              inp.reset();
            }}
            data="median-example"
          />
          <StepControls st={st} />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>Input 5 × 5<EditedBadge on={inp.edited} /></>}>
              <NumGrid grid={g} label="Input" range={[0, hiV]} cell={(y, x) => (y >= wy && y < wy + 3 && x >= wx && x < wx + 3 ? { ring: WIN } : undefined)} edit={inp.edit} data="median-input" />
              <GridTools e={inp} label="input" data="median-input" />
            </GridBox>
            <GridBox title="Median 3 × 3">
              <NumGrid grid={show(med)} label="Median output" range={[0, hiV]} cell={ring} data="median-output" />
            </GridBox>
            <GridBox title="Mean (box blur)">
              <NumGrid grid={show(avg)} label="Mean output" range={[0, hiV]} cell={ring} data="mean-output" />
            </GridBox>
          </div>
          <div className="max-w-full overflow-x-auto">
            <div className="inline-flex gap-1 font-mono text-sm" aria-label="The 9 values sorted" data-sorted={sorted.join(",")}>
              {sorted.map((v, i) => (
                <span key={i} className={`grid h-8 w-8 place-items-center rounded-md border ${i === 4 ? "border-2 font-bold" : "border-border bg-inset"}`} style={i === 4 ? { borderColor: OUT } : undefined}>
                  {v}
                </span>
              ))}
            </div>
          </div>
          <Arithmetic>
            <div>
              Sorted: {sorted.join(", ")}. The 5th value: <b data-median-value={median}>{median}</b>
            </div>
            <div>
              Mean: ({vals.join(" + ")}) / 9 = {fmt(vals.reduce((a, b) => a + b, 0))} / 9 = <span data-mean-value={fmt(mean)}>{fmt(mean)}</span>
            </div>
          </Arithmetic>
          {!inp.edited && example === "speck" && st.i === 4 && (
            <Verdict tone="good" title="The speck is gone.">
              The median gives exactly 2. The mean gives 25 / 9 ≈ 2.78: the speck is spread over all 9 windows that hold it.
            </Verdict>
          )}
          {inp.edited && (
            <Verdict tone="info" title="Your numbers.">
              <span data-median-verdict>
                In this window the median is {fmt(median)} and the mean {fmt(mean)}
                {median === mean ? ": the same." : `: they differ by ${fmt(Math.abs(mean - median))}.`}{" "}
                {(() => {
                  // one value stands apart when its gap to the next value is more than twice the spread of the other 8
                  const gapHi = sorted[8] - sorted[7];
                  const gapLo = sorted[1] - sorted[0];
                  const far = gapHi > 2 * Math.max(1, sorted[7] - sorted[0]) ? sorted[8] : gapLo > 2 * Math.max(1, sorted[8] - sorted[1]) ? sorted[0] : null;
                  return far === null ? "No single value stands far apart from the others here." : `The value ${fmt(far)} stands far apart: it lands at an end of the sorted row, so the median ignores it while the mean is pulled towards it.`;
                })()}
              </span>
            </Verdict>
          )}
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={src} />
          <Segmented label="Salt and pepper" value={amount} options={[["4", "4 %"], ["10", "10 %"], ["20", "20 %"]] as const} onChange={setAmount} data="median-amount" />
          <JobView state={job} aspect={src.aspect} cols={3}>
            {(d) => (
              <div className="grid min-w-0 gap-3 sm:grid-cols-3">
                {(
                  [
                    [d.noisy, "With noise"],
                    [d.box, "Box blur 3 × 3 (mean)"],
                    [d.med, "Median 3 × 3"],
                  ] as const
                ).map(([img, label], i) => (
                  <figure key={i} className="min-w-0" data-out-canvas={i === 2 ? "" : undefined}>
                    <ImgCanvas img={img} label={label} className="rounded-md border border-border" />
                    <figcaption className="mt-1 text-xs text-foreground/70">{label}</figcaption>
                  </figure>
                ))}
              </div>
            )}
          </JobView>
          <p className="text-xs text-foreground/70">The blur spreads each speck into a grey smudge. The median deletes it and keeps the edges sharp. Above about 20 % noise, a 3 × 3 window can hold 5 bad pixels and the median fails too.</p>
        </div>
      }
    />
  );
}
