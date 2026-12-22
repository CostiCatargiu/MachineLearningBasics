"use client";

import { useState } from "react";
import { ImgCanvas } from "../../demos/opencv/ImgCanvas";
import { Arithmetic, EditedBadge, GridBox, GridTools, KernelBox, NumGrid, OUT, OpView, Segmented, StepControls, Verdict, WIN, useGridEdit, useKernelEdit, useStepper } from "./ui";
import { POOL_4x4, POOL_7x7, dotText, fmt, outSize, windowAt } from "./grid";
import type { Grid, Kern } from "./grid";
import { PY_HEAD, npArray, npKernel } from "./code";
import { SourcePicker, useSource } from "./source";
import { JobView, useOpsJob } from "./useOpsJob";

type Mode = "max2" | "avg2" | "max3" | "gap" | "conv2";

const MODES: { id: Mode; label: string }[] = [
  { id: "max2", label: "Max 2 × 2, stride 2" },
  { id: "avg2", label: "Average 2 × 2, stride 2" },
  { id: "max3", label: "Max 3 × 3, stride 2" },
  { id: "gap", label: "Global average" },
  { id: "conv2", label: "Stride-2 convolution" },
];

const VEDGE: Grid = [
  [-1, 0, 1],
  [-1, 0, 1],
  [-1, 0, 1],
];

function setup(mode: Mode): { g: Grid; k: number; s: number } {
  if (mode === "max2" || mode === "avg2") return { g: POOL_4x4, k: 2, s: 2 };
  if (mode === "gap") return { g: POOL_4x4, k: 4, s: 4 };
  return { g: POOL_7x7, k: 3, s: 2 };
}

const VEDGE_K: Kern = { num: VEDGE, div: 1 };

function poolCode(mode: Mode, g: Grid, k: number, s: number, ker: Kern) {
  const isMax = mode === "max2" || mode === "max3";
  const what = mode === "conv2" ? "(w * K).sum()" : isMax ? "w.max()" : "w.mean()";
  return `${PY_HEAD}
${npArray("x", g)}
${mode === "conv2" ? `${npKernel("K", ker)}\n` : ""}k, s = ${k}, ${s}                              # window and stride
n = (x.shape[0] - k) // s + 1
out = np.zeros((n, n))
for i in range(n):
    for j in range(n):
        w = x[i * s:i * s + k, j * s:j * s + k]
        out[i, j] = ${what}
show(out, 4)`;
}

export function PoolOp({ choice, pos }: { choice?: string; pos?: number }) {
  const [mode, setMode] = useState<Mode>(MODES.some((m) => m.id === choice) ? (choice as Mode) : "max2");
  const base = setup(mode);
  const inp = useGridEdit(base.g, { min: 0, max: 99, randMax: 9 });
  const ker = useKernelEdit(VEDGE_K);
  const g = inp.g;
  const { k, s } = base;
  const lessonNumbers = !inp.edited && !ker.edited;
  const on = outSize(g.length, k, 0, s);
  const st = useStepper(on * on, pos ?? 0);
  const oy = Math.floor(st.i / on);
  const ox = st.i % on;
  const win = windowAt(g, oy * s, ox * s, k);
  const vals = win.flat();
  const value = (w: Grid) => {
    const v = w.flat();
    if (mode === "max2" || mode === "max3") return Math.max(...v);
    if (mode === "conv2") return dotText(w, ker.k.num, ker.k.div).value;
    return v.reduce((a, b) => a + b, 0) / v.length;
  };
  const out: Grid = Array.from({ length: on }, (_, i) => Array.from({ length: on }, (_, j) => value(windowAt(g, i * s, j * s, k))));
  const shown = out.map((r, i) => r.map((v, j) => (i * on + j <= st.i ? v : null)));
  const cur = value(win);
  const hiV = Math.max(9, ...g.flat());
  const isMax = mode === "max2" || mode === "max3";
  // which input cell won: the first maximum of the window
  const winIdx = isMax ? vals.indexOf(cur) : -1;
  const wy = oy * s;
  const wx = ox * s;
  const arith =
    mode === "conv2"
      ? dotText(win, ker.k.num, ker.k.div).text
      : isMax
        ? `max(${vals.join(", ")}) = ${fmt(cur)}`
        : `(${vals.join(" + ")}) / ${vals.length} = ${fmt(vals.reduce((a, b) => a + b, 0))} / ${vals.length} = ${fmt(cur, 4)}`;

  // the image: pooling a feature map (the edge strength), shown with large pixels
  const src = useSource("coins");
  const [factor, setFactor] = useState<"2" | "4" | "8">("4");
  const job = useOpsJob({ op: "pooling", src: src.src, factor: Number(factor), mode });

  return (
    <OpView
      title={mode === "gap" ? "global average pooling" : mode === "conv2" ? "a stride-2 convolution instead of pooling" : "pooling"}
      idea={
        mode === "gap" ? (
          <p>Global average pooling takes the mean of a whole feature map: one number per channel. Modern CNNs use it at the end, so 512 maps of 7 × 7 become 512 numbers whatever the image size.</p>
        ) : mode === "conv2" ? (
          <p>A convolution with stride 2 also halves the map, like 2 × 2 pooling. The difference: it has 9 learned weights per channel, so the network chooses what to keep, while pooling has no weights and always keeps the maximum or the mean.</p>
        ) : (
          <>
            <p>Pooling cuts a feature map into small blocks and keeps one number per block: the largest (max pooling) or the mean (average pooling). It keeps that a pattern is present in the block and throws away exactly where. It has no weights and works on each channel separately.</p>
            {mode === "max3" && <p>With a 3 × 3 window and stride 2 the windows overlap by one row and one column, as in AlexNet.</p>}
          </>
        )
      }
      formula={
        mode === "gap"
          ? "y = \\frac{1}{HW} \\sum_{i,j} X[i, j]"
          : mode === "conv2"
            ? "Y[i, j] = \\sum_{a,b} X[2i + a,\\, 2j + b]\\, K[a, b]"
            : isMax
              ? "Y[i, j] = \\max_{0 \\le u, v < k} X[s i + u,\\; s j + v]"
              : "Y[i, j] = \\frac{1}{k^2} \\sum_{0 \\le u, v < k} X[s i + u,\\; s j + v]"
      }
      lessons={[
        { slug: "cnn-architectures", anchor: "pooling", section: "Pooling" },
        ...(mode === "conv2" ? [{ slug: "convolutions", anchor: "the-size-of-the-output", section: "The size of the output" }] : []),
      ]}
      code={
        mode === "gap"
          ? "import torch.nn as nn\ngap = nn.AdaptiveAvgPool2d(1)     # (N, C, H, W) -> (N, C, 1, 1)\n# NumPy: x.mean(axis=(-2, -1))"
          : mode === "conv2"
            ? "import torch.nn as nn\ndown = nn.Conv2d(64, 64, kernel_size=3, stride=2, padding=1)  # learned\npool = nn.MaxPool2d(2)                                        # no weights"
            : `import numpy as np, torch.nn as nn\nblocks = x.reshape(2, 2, 2, 2)\nprint(blocks.${isMax ? "max" : "mean"}(axis=(1, 3)))\npool = nn.${isMax ? "MaxPool2d" : "AvgPool2d"}(kernel_size=${k}, stride=${s})`
      }
      tryThis={
        mode === "gap" ? (
          <>Check the mean: the 16 values add up to 45, so the one output is 45 / 16 = 2.8125 (with the lesson&apos;s example). Click a number of the map to change it.</>
        ) : isMax ? (
          <>Step through the 4 blocks: you get 6, 2, 2 and 8, as in lesson 14. Then pick Average: the same map gives 3.5, 1, 1 and 5.75. In the image, a coin edge survives max pooling 8 times but fades with the average. Click a number of the map to change it.</>
        ) : (
          <>Compare the 4 averages with the 4 maxima of the same blocks: the strong 8 of the last block becomes 5.75 in the average (with the lesson&apos;s example).</>
        )
      }
      live={{
        numpy: poolCode(mode, g, k, s, ker.k),
        real:
          mode === "conv2"
            ? "import torch, torch.nn as nn\ndown = nn.Conv2d(1, 1, kernel_size=3, stride=2, padding=1, bias=False)   # learned\nout = down(torch.tensor(fmap)[None, None].float())"
            : `import torch, torch.nn as nn\npool = nn.${mode === "gap" ? "AdaptiveAvgPool2d(1)" : `${isMax ? "MaxPool2d" : "AvgPool2d"}(kernel_size=${k}, stride=${s})`}\nout = pool(torch.tensor(fmap)[None, None].float())   # fmap: the edge strength of the photo`,
        realTitle: "PyTorch, on the real feature map",
      }}
      numbers={
        <div className="space-y-3">
          <Segmented
            label="Operation"
            value={mode}
            options={MODES.map((m) => [m.id, m.label] as const)}
            onChange={(m) => {
              setMode(m);
              if (setup(m).g !== base.g) inp.reset();
              st.set(0);
            }}
            data="pool-mode"
          />
          <StepControls st={st} label="Block" />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>{`Feature map ${g.length} × ${g.length}`}<EditedBadge on={inp.edited} /></>}>
              <NumGrid
                grid={g}
                label="Feature map"
                range={[0, hiV]}
                edit={inp.edit}
                cell={(y, x) => {
                  const inWin = y >= wy && y < wy + k && x >= wx && x < wx + k;
                  const winner = inWin && winIdx >= 0 && (y - wy) * k + (x - wx) === winIdx;
                  return inWin ? { ring: winner ? OUT : WIN, bold: winner } : { dim: mode !== "gap" };
                }}
                data="pool-input"
              />
              <GridTools e={inp} label="feature map" data="pool-input" />
            </GridBox>
            {mode === "conv2" && <KernelBox title="Kernel (learned in a CNN)" e={ker} data="pool-kernel" />}
            <GridBox title={`Output ${on} × ${on}`} note={`(${g.length} − ${k}) / ${s} + 1 = ${on}${mode === "max3" ? ". The windows overlap." : ""}`}>
              <NumGrid grid={shown} label="Output" shade={mode === "conv2" ? "signed" : "gray"} range={mode === "conv2" ? undefined : [0, hiV]} digits={4} cell={(y, x) => (y === oy && x === ox ? { ring: OUT, bold: true } : undefined)} data="pool-output" />
            </GridBox>
          </div>
          <Arithmetic>
            <span data-pool-text>{arith}</span>
          </Arithmetic>
          {isMax && (
            <Verdict tone="info" title="Kept and lost.">
              Kept: the strongest response of each block ({out.flat().map((v) => fmt(v)).join(", ")}). Lost: the other {k * k - 1} values of each block and where in the block the maximum was. If a strong value moves by one cell but stays in its block, the output does not change.
            </Verdict>
          )}
          {mode === "avg2" && (
            <Verdict tone="info" title="Every value counts.">
              {lessonNumbers ? (
                "The average keeps a bit of every value, so a single strong response is diluted: the 8 of the last block becomes 5.75."
              ) : (
                <span data-pool-verdict>
                  {(() => {
                    const blocks = Array.from({ length: on * on }, (_, b) => windowAt(g, Math.floor(b / on) * s, (b % on) * s, k).flat());
                    const drops = blocks.map((v, b) => ({ b, max: Math.max(...v), avg: out[Math.floor(b / on)][b % on] }));
                    const d = drops.reduce((a, c) => (c.max - c.avg > a.max - a.avg + 1e-9 ? c : a), drops[0]);
                    return d.max === d.avg
                      ? "The average keeps a bit of every value. Here every block is flat, so the average equals the maximum."
                      : `The average keeps a bit of every value, so a strong response is diluted: the ${fmt(d.max)} of block ${d.b + 1} becomes ${fmt(d.avg, 4)}.`;
                  })()}
                </span>
              )}
            </Verdict>
          )}
          {mode === "gap" && inp.edited && (
            <Verdict tone="info" title="One number for the whole map.">
              <span data-pool-verdict>
                The {g.length * g.length} values add up to {fmt(g.flat().reduce((a, b) => a + b, 0))}, so the output is {fmt(g.flat().reduce((a, b) => a + b, 0))} / {g.length * g.length} = {fmt(out[0][0], 4)}.
              </span>
            </Verdict>
          )}
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={src} />
          <Segmented label="Shrink by" value={factor} options={[["2", "2 (once)"], ["4", "4 (twice)"], ["8", "8 (3 times)"]] as const} onChange={setFactor} data="pool-factor" />
          <p className="text-xs text-foreground/70">The input is a feature map: the edge strength of the photo (Sobel). Each step {mode === "conv2" ? "is a stride-2 convolution with padding 1 (here with a 3 × 3 Gaussian kernel; a CNN learns its own)" : `is a ${mode === "max3" ? "3 × 3" : "2 × 2"} ${mode === "avg2" || mode === "gap" ? "average" : "max"} pooling with stride 2`}, shown with large pixels so the size matches.</p>
          <JobView state={job} aspect={src.aspect}>
            {({ inImg, res, fw, fh, gap }) => (
              <>
                <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                  <figure className="min-w-0">
                    <ImgCanvas img={inImg} label="Feature map: edge strength" className="rounded-md border border-border" />
                    <figcaption className="mt-1 text-xs text-foreground/70">
                      Feature map ({fw} × {fh})
                    </figcaption>
                  </figure>
                  <figure className="min-w-0" data-out-canvas>
                    <ImgCanvas img={res} label="After pooling" pixelated className="rounded-md border border-border" />
                    <figcaption className="mt-1 text-xs text-foreground/70">
                      After {Math.log2(Number(factor))} step{factor === "2" ? "" : "s"} ({Math.round(res.w / Number(factor))} × {Math.round(res.h / Number(factor))})
                    </figcaption>
                  </figure>
                </div>
                {mode === "gap" && (
                  <p className="mt-2 text-sm">
                    Global average of this whole map: <b className="font-mono">{fmt(gap, 2)}</b>, one number for {fw * fh} values.
                  </p>
                )}
              </>
            )}
          </JobView>
        </div>
      }
    />
  );
}
