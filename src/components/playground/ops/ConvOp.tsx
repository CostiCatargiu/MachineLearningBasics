"use client";

import { useMemo, useState } from "react";
import { Arithmetic, Controls, EditedBadge, Formula, GridBox, GridTools, ImagePair, KernelBadge, KernelBox, NumGrid, OUT, OpView, Segmented, StepControls, Tip, Verdict, WIN, useGridEdit, useKernelEdit, useStepper } from "./ui";
import { CONV_6x6, RUNNING, SPECK, argMax, dotText, flip, fmt, gridSum, kernOf, kernelById, outSize, padGrid, windowAt } from "./grid";
import type { Grid, Kern, KernelId, PadMode } from "./grid";
import { PY_HEAD, npArray, npKernel } from "./code";
import { SourcePicker, useSource } from "./source";
import { JobView, useOpsJob } from "./useOpsJob";

export type ConvSettings = { example?: ExampleId; kernel?: KernelId; pad?: 0 | 1 | 2; padMode?: PadMode; stride?: 1 | 2 | 3; flip?: boolean; pos?: number };

type ExampleId = "edge" | "speck" | "running";

const EXAMPLES: Record<ExampleId, { label: string; grid: Grid; kernel: KernelId; about: string }> = {
  edge: { label: "Dark to bright (6 × 6)", grid: CONV_6x6, kernel: "vedge", about: "The image of lesson 12's animation: dark on the left, bright on the right." },
  speck: { label: "Speck on a wall (5 × 5)", grid: SPECK, kernel: "box", about: "Lesson 12's grey wall of 100 with one noisy speck of 190." },
  running: { label: "Running example (5 × 5)", grid: RUNNING, kernel: "box", about: "Lesson 13's image: dark (0) on the left, bright (9) on the right, with a step in the edge." },
};

const KERNEL_CHOICES: KernelId[] = ["vedge", "box", "gauss", "sharpen", "sobelx", "sobely", "laplacian"];

const NP_PAD: Record<PadMode, string> = { zero: '"constant"', reflect: '"reflect"', replicate: '"edge"' };
const CV_PAD: Record<PadMode, string> = { zero: "cv2.BORDER_CONSTANT", reflect: "cv2.BORDER_REFLECT_101", replicate: "cv2.BORDER_REPLICATE" };

function convCode(image: Grid, k: Kern, pad: number, padMode: PadMode, stride: number, flipped: boolean) {
  return `${PY_HEAD}
${npArray("image", image)}
${npKernel("K", k)}
${flipped ? "K = K[::-1, ::-1]                      # flip: a true convolution\n" : ""}p, s = ${pad}, ${stride}                           # padding and stride
x = np.pad(image, p, mode=${NP_PAD[padMode as PadMode]})${pad === 0 ? "   # p = 0: no padding" : ""}
n = (x.shape[0] - 3) // s + 1               # (n + 2p - k) // s + 1
out = np.zeros((n, n))
for i in range(n):
    for j in range(n):
        window = x[i * s:i * s + 3, j * s:j * s + 3]
        out[i, j] = (window * K).sum()      # multiply and add
show(out)`;
}

function convReal(k: Kern, pad: number, padMode: PadMode, stride: number, flipped: boolean) {
  return `import cv2, numpy as np
gray = cv2.cvtColor(cv2.imread("coins.jpg"), cv2.COLOR_BGR2GRAY).astype(np.float32)
${npKernel("K", k).replace("dtype=float", "dtype=np.float32")}
${flipped ? "K = K[::-1, ::-1]\n" : ""}x = cv2.copyMakeBorder(gray, ${pad}, ${pad}, ${pad}, ${pad}, ${CV_PAD[padMode]})
out = cv2.filter2D(x, cv2.CV_32F, K)[1:-1, 1:-1]   # correlation, keep the valid part
out = out[::${stride}, ::${stride}]                 # stride`;
}

export function ConvOp({ variant, init }: { variant: "basic" | "padstride"; init?: ConvSettings }) {
  const [example, setExample] = useState<ExampleId>(init?.example ?? (variant === "basic" ? "edge" : "speck"));
  const [kernelId, setKernelId] = useState<KernelId>(init?.kernel ?? EXAMPLES[init?.example ?? (variant === "basic" ? "edge" : "speck")].kernel);
  const [pad, setPad] = useState<0 | 1 | 2>(init?.pad ?? (variant === "basic" ? 0 : 1));
  const [padMode, setPadMode] = useState<PadMode>(init?.padMode ?? "zero");
  const [stride, setStride] = useState<1 | 2 | 3>(init?.stride ?? (variant === "basic" ? 1 : 2));
  const [flipped, setFlipped] = useState(init?.flip ?? false);

  const ex = EXAMPLES[example];
  const kbase = kernelById(kernelId);
  const inp = useGridEdit(ex.grid, { min: 0, max: 255, randMax: example === "speck" ? 255 : 9 });
  const ker = useKernelEdit(kernOf(kbase));
  const kdef = { ...kbase, num: ker.k.num, div: ker.k.div, label: ker.edited ? "Your kernel" : kbase.label, about: ker.edited ? "" : kbase.about };
  const image = inp.g;
  const num = flipped ? flip(kdef.num) : kdef.num;
  const n = image.length;
  const k = 3;
  const { grid: padded, isPad } = padGrid(image, pad, padMode);
  const on = outSize(n, k, pad, stride);
  const st = useStepper(on * on, init?.pos ?? 0);
  const oy = Math.floor(st.i / on);
  const ox = st.i % on;
  const wy = oy * stride;
  const wx = ox * stride;
  const win = windowAt(padded, wy, wx, k);
  const cur = dotText(win, num, kdef.div);

  const full: Grid = useMemo(() => {
    const out: Grid = [];
    for (let i = 0; i < on; i++) {
      const row: number[] = [];
      for (let j = 0; j < on; j++) row.push(dotText(windowAt(padded, i * stride, j * stride, k), num, kdef.div).value);
      out.push(row);
    }
    return out;
  }, [padded, on, stride, num, kdef.div]);
  const shown = full.map((r, i) => r.map((v, j) => (i * on + j <= st.i ? v : null)));
  const signed = Math.abs(gridSum(kdef.num)) < 1e-9;
  const lo = Math.min(...image.flat(), 0);
  const hi = Math.max(...image.flat(), 1);
  const lessonNumbers = !inp.edited && !ker.edited;
  const isAverage = !signed && Math.abs(gridSum(kdef.num) / kdef.div - 1) < 1e-9 && kdef.num.flat().every((v) => v >= 0);
  const outAll = full.flat();
  const computedVerdict = (() => {
    if (lessonNumbers) return null;
    const oMin = Math.min(...outAll);
    const oMax = Math.max(...outAll);
    const top = argMax(full);
    const first = `The output goes from ${fmt(oMin)} to ${fmt(oMax)}; the input from ${fmt(Math.min(...image.flat()))} to ${fmt(Math.max(...image.flat()))}.`;
    const best = ` The largest output, ${fmt(top.v)}, is at row ${top.y + 1}, column ${top.x + 1}${top.ties > 1 ? ` (and ${top.ties - 1} more cell${top.ties > 2 ? "s" : ""} with the same value)` : ""}.`;
    const zeroPadNote =
      pad > 0 && padMode === "zero" && isAverage && full[0][0] < image[0][0] - 1e-9
        ? ` The top-left output is ${fmt(full[0][0])} while the top-left pixel is ${fmt(image[0][0])}: the zeros of the padding pull the border down.`
        : "";
    return first + best + zeroPadNote;
  })();

  const changeExample = (e: ExampleId) => {
    setExample(e);
    setKernelId(EXAMPLES[e].kernel);
    ker.reset();
    inp.reset();
    st.set(0);
  };

  // the real image
  const src = useSource("coins");
  const job = useOpsJob({ op: "conv", src: src.src, pad, padMode, stride, k: num.flat().map((v) => v / kdef.div), signed });

  const sizeTex = `n_{\\text{out}} = \\left\\lfloor \\frac{${n} + 2 \\cdot ${pad} - 3}{${stride}} \\right\\rfloor + 1 = ${on}`;
  const speckNote = example === "speck" && kernelId === "box" && !flipped && lessonNumbers;

  return (
    <OpView
      title={variant === "basic" ? "the sliding dot product" : "padding, stride and the output size"}
      idea={
        variant === "basic" ? (
          <>
            <p>A kernel of 9 weights slides over the image. At each position it multiplies the 9 pixels under it by the 9 weights and adds the products. That sum is one pixel of the output, the feature map.</p>
            <p>
              Strictly this is a correlation: a mathematician&apos;s convolution flips the kernel first. Deep learning libraries do not flip, and for a learned kernel it makes no difference. Tick <i>Flip the kernel</i> to see the difference.
            </p>
          </>
        ) : (
          <>
            <p>
              Without padding a 3 × 3 kernel cannot sit on the border pixels, so the output loses a 1-pixel frame. Padding adds p cells around the image (zeros, or a mirror of the image). The stride s is the step of the window: stride 2 skips every other position and halves the output.
            </p>
          </>
        )
      }
      formula={variant === "basic" ? "S[i, j] = \\sum_{a=0}^{k-1} \\sum_{b=0}^{k-1} I[i + a,\\, j + b] \\cdot K[a, b]" : "n_{\\text{out}} = \\left\\lfloor \\frac{n + 2p - k}{s} \\right\\rfloor + 1"}
      lessons={
        variant === "basic"
          ? [{ slug: "convolutions", anchor: "the-operation", section: "The operation" }]
          : [
              { slug: "convolutions", anchor: "the-size-of-the-output", section: "The size of the output" },
              { slug: "small-object-detection", anchor: "why-tiny-targets-are-hard", section: "Why tiny targets are hard" },
            ]
      }
      code={
        variant === "basic"
          ? "import numpy as np\nfrom scipy.signal import correlate2d\nK = np.array([[-1, 0, 1]] * 3)\nS = correlate2d(I, K, mode=\"valid\")      # what CNNs call convolution\n# cv2.filter2D(img, cv2.CV_32F, K) does the same, same size"
          : "import torch.nn as nn\nconv = nn.Conv2d(1, 1, kernel_size=3, padding=1, stride=2)\n# n_out = (n + 2p - k) // s + 1\nprint((224 + 2 * 1 - 3) // 2 + 1)   # 112"
      }
      tryThis={
        variant === "basic" ? (
          <>Pick the speck on a wall and press Play: every window that holds the 190 gives 110 (with the lesson&apos;s example). Then tick Flip the kernel with Sobel x: every value changes sign. Click a number of the input or the kernel to change it.</>
        ) : (
          <>Set padding 0, then 1, then 2 with stride 1 and watch the output go from 3 × 3 to 5 × 5 to 7 × 7. Then pick stride 2. In the image, zero padding darkens the border of a blur; reflect does not.</>
        )
      }
      live={{ numpy: convCode(image, ker.k, pad, padMode, stride, flipped), real: convReal(ker.k, pad, padMode, stride, flipped) }}
      numbers={
        <div className="space-y-3">
          <Controls>
            <Segmented label="Example" value={example} options={(Object.keys(EXAMPLES) as ExampleId[]).map((e) => [e, EXAMPLES[e].label] as const)} onChange={changeExample} data="conv-example" />
          </Controls>
          <Controls>
            <Segmented
              label="Kernel"
              value={kernelId}
              options={KERNEL_CHOICES.map((id) => [id, kernelById(id).label] as const)}
              onChange={(v) => {
                setKernelId(v);
                ker.reset();
              }}
              data="conv-kernel"
            />
          </Controls>
          <Controls>
            <Segmented label="Padding" value={String(pad) as "0" | "1" | "2"} options={[["0", "none"], ["1", "1"], ["2", "2"]] as const} onChange={(v) => { setPad(Number(v) as 0 | 1 | 2); st.set(0); }} data="conv-pad" />
            {pad > 0 && <Segmented label="Fill" value={padMode} options={[["zero", "zeros"], ["reflect", "reflect"], ["replicate", "repeat edge"]] as const} onChange={setPadMode} data="conv-fill" />}
            <Segmented label="Stride" value={String(stride) as "1" | "2" | "3"} options={[["1", "1"], ["2", "2"], ["3", "3"]] as const} onChange={(v) => { setStride(Number(v) as 1 | 2 | 3); st.set(0); }} data="conv-stride" />
            <label className="flex items-center gap-1.5 text-sm text-foreground/80">
              <Tip text="Turn the kernel by 180 degrees before sliding it, as the mathematical convolution does. CNNs skip the flip (cross-correlation).">
                <input type="checkbox" checked={flipped} onChange={(e) => setFlipped(e.target.checked)} data-conv-flip />
              </Tip>
              Flip the kernel (true convolution)
            </label>
          </Controls>
          <p className="text-xs text-foreground/70">
            {inp.edited ? "Your numbers." : ex.about} {kdef.about} Click any number of the input or the kernel to change it.
          </p>
          <StepControls st={st} describe={() => `Output row ${oy + 1}, column ${ox + 1}: the window's top-left cell is row ${wy + 1 - pad}, column ${wx + 1 - pad} of the image.`} />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>{`Input ${n} × ${n}${pad ? ` with padding ${pad} (${padMode === "zero" ? "zeros" : padMode === "reflect" ? "mirror" : "repeated edge"}, in italics)` : ""}`}<EditedBadge on={inp.edited} /></>}>
              <NumGrid
                grid={padded}
                label="Input with the window"
                range={[lo, hi]}
                cell={(y, x) => {
                  const inWin = y >= wy && y < wy + k && x >= wx && x < wx + k;
                  return { ring: inWin ? WIN : undefined, pad: isPad[y][x], dim: isPad[y][x] && !inWin };
                }}
                size={padded.length > 7 ? "sm" : "md"}
                edit={{ ...inp.edit, can: (y, x) => !isPad[y][x], onSet: (y, x, v) => inp.edit.onSet(y - pad, x - pad, v) }}
                data="conv-input"
              />
              <GridTools e={inp} label="input" data="conv-input" />
            </GridBox>
            {flipped ? (
              <GridBox title="Kernel, flipped" note="Untick Flip to edit the kernel.">
                <div className="flex items-center gap-1">
                  {kdef.div !== 1 && <span className="font-mono text-xs">1/{fmt(kdef.div)} ×</span>}
                  <NumGrid grid={num} label="Kernel" shade="none" data="conv-kernel-grid" />
                </div>
              </GridBox>
            ) : (
              <KernelBox title="Kernel" e={ker} data="conv-kernel" note={kdef.div !== 1 ? `Each weight is divided by ${fmt(kdef.div)}.` : undefined} />
            )}
            <GridBox title={`Output ${on} × ${on}`}>
              <NumGrid
                grid={shown}
                label="Output, filled position by position"
                shade={signed ? "signed" : "gray"}
                range={signed ? undefined : [lo, hi]}
                cell={(y, x) => (y === oy && x === ox ? { ring: OUT, bold: true } : undefined)}
                data="conv-output"
              />
            </GridBox>
          </div>
          <Arithmetic>
            <span className="text-foreground/65">Output ({oy + 1}, {ox + 1}) = </span>
            <span data-conv-text>{cur.text}</span>
          </Arithmetic>
          <div className="rounded-lg border border-border bg-inset px-3 py-1" data-size-formula={`${n},${pad},${stride},${on}`}>
            <Formula tex={sizeTex} />
          </div>
          {speckNote && pad === 0 && stride === 1 && (
            <Verdict tone="good" title="The speck fades.">
              8 · 100 · 1/9 + 190 · 1/9 = 990 / 9 = 110. The speck stood out by 90; now it stands out by 10. Every one of the 9 windows that holds the speck gives 110, so the extra 90 is spread as 10 over 9 pixels.
            </Verdict>
          )}
          {speckNote && pad > 0 && padMode === "zero" && (
            <Verdict tone="warn" title="Zero padding darkens the border.">
              A corner window holds 4 wall pixels and 5 zeros: 4 · 100 / 9 = {fmt(400 / 9)}. Choose reflect to keep the wall at 100.
            </Verdict>
          )}
          {computedVerdict && st.i === st.count - 1 && (
            <Verdict tone="info" title="Your numbers.">
              <span data-conv-verdict>{computedVerdict}</span>
            </Verdict>
          )}
          {variant === "padstride" && <SizeCalculator />}
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={src} />
          <JobView state={job} aspect={src.aspect}>
            {({ input: gray, out }) => (
              <ImagePair
                input={gray}
                output={out}
                outLabel={`${kdef.label}${flipped ? ", flipped" : ""}, padding ${pad}, stride ${stride}`}
                middle={<KernelBadge k={num} div={kdef.div} />}
                note={
                  signed
                    ? "The kernel's weights add up to 0, so the output is signed: cyan for positive values, pink for negative, black for 0."
                    : `Output size: (${gray.w} + 2·${pad} − 3) / ${stride} + 1 = ${out.w} wide and (${gray.h} + 2·${pad} − 3) / ${stride} + 1 = ${out.h} high, rounded down.`
                }
              />
            )}
          </JobView>
        </div>
      }
    />
  );
}

const TABLE: [number, number, number, number, string][] = [
  [224, 3, 0, 1, "loses a 1-pixel border"],
  [224, 3, 1, 1, "the usual layer: same size in and out"],
  [224, 3, 1, 2, "halves the size, like pooling"],
  [224, 7, 3, 2, "the first layer of many large CNNs"],
];

const CALC_TIPS = {
  n: "The width of the input in pixels. The output grows with it.",
  k: "The side of the kernel. A larger kernel gives a smaller output.",
  p: "The border added on each side. More padding gives a larger output.",
  s: "How many pixels the kernel moves per step. Stride 2 about halves the output.",
};

/** n, k, p and s as number inputs, with the lesson's table of a 224-pixel photo as presets. */
function SizeCalculator() {
  const [v, setV] = useState({ n: 224, k: 3, p: 1, s: 2 });
  const out = outSize(v.n, v.k, v.p, v.s);
  const field = (key: "n" | "k" | "p" | "s", label: string, min: number, max: number) => (
    <label className="flex items-center gap-1.5 text-sm">
      <span className="text-foreground/75">{label}</span>
      <Tip text={CALC_TIPS[key]}>
      <input
        type="number"
        min={min}
        max={max}
        value={v[key]}
        onChange={(e) => {
          const x = Math.round(Number(e.target.value));
          if (Number.isFinite(x)) setV({ ...v, [key]: Math.min(max, Math.max(min, x)) });
        }}
        className="w-20 rounded-md border border-border bg-inset px-2 py-1 font-mono text-sm"
        data-calc={key}
      />
      </Tip>
    </label>
  );
  return (
    <div className="space-y-2 rounded-lg border border-border p-3" data-size-calc>
      <p className="text-sm font-semibold">Output size calculator</p>
      <div className="flex flex-wrap gap-3">
        {field("n", "input n", 1, 4096)}
        {field("k", "kernel k", 1, 15)}
        {field("p", "padding p", 0, 10)}
        {field("s", "stride s", 1, 8)}
      </div>
      <p className="font-mono text-sm" data-calc-out={out}>
        ⌊({v.n} + 2·{v.p} − {v.k}) / {v.s}⌋ + 1 = ⌊{v.n + 2 * v.p - v.k} / {v.s}⌋ + 1 = <b>{out > 0 ? `${out} × ${out}` : "no output (the kernel does not fit)"}</b>
      </p>
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-[26rem] text-left text-xs">
          <thead className="text-foreground/70">
            <tr>
              <th className="py-1 pr-2 font-medium">Kernel</th>
              <th className="pr-2 font-medium">Padding</th>
              <th className="pr-2 font-medium">Stride</th>
              <th className="pr-2 font-medium">Output on a 224 px photo</th>
              <th className="font-medium">Used for</th>
            </tr>
          </thead>
          <tbody>
            {TABLE.map(([n, k, p, s, use]) => (
              <tr key={`${k}-${p}-${s}`} className="border-t border-border">
                <td className="py-1 pr-2">
                  <Tip text={`Put this row's numbers into the calculator: ${use}.`}>
                  <button type="button" className="text-accent-2 underline-offset-2 hover:underline" onClick={() => setV({ n, k, p, s })}>
                    {k} × {k}
                  </button>
                  </Tip>
                </td>
                <td className="pr-2">{p}</td>
                <td className="pr-2">{s}</td>
                <td className="pr-2 font-mono" data-table-out={outSize(n, k, p, s)}>
                  {outSize(n, k, p, s)} × {outSize(n, k, p, s)}
                </td>
                <td>{use}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-foreground/70">
        Stride also decides what a small object becomes. A detector&apos;s feature map at stride 8 has one cell per 8 × 8 pixels, so a 16-pixel object covers 2 × 2 cells; at stride 32 it covers less than one cell (lesson 22).
      </p>
    </div>
  );
}
