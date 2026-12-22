"use client";

import { useState } from "react";
import { ImgCanvas } from "../../demos/opencv/ImgCanvas";
import { Arithmetic, EditedBadge, GridBox, GridTools, KernelBox, NumGrid, OUT, OpView, Segmented, StepControls, Tip, Verdict, WIN, useGridEdit, useKernelEdit, useStepper } from "./ui";
import type { KernelEdit } from "./ui";
import { argMax, correlate, dotText, fmt } from "./grid";
import type { Grid, Kern } from "./grid";
import { PY_HEAD, npArray } from "./code";
import { SourcePicker, useSource } from "./source";
import { JobView, useOpsJob } from "./useOpsJob";

/** An 8 x 8 drawing of a 7: a bar on top and a diagonal stroke (0 is black, 9 is white). */
const SEVEN: Grid = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 9, 9, 9, 9, 9, 9, 0],
  [0, 0, 0, 0, 0, 9, 9, 0],
  [0, 0, 0, 0, 9, 9, 0, 0],
  [0, 0, 0, 9, 9, 0, 0, 0],
  [0, 0, 0, 9, 9, 0, 0, 0],
  [0, 0, 9, 9, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const FILTERS: { id: string; label: string; k: Grid; about: string }[] = [
  { id: "v", label: "Vertical edge", k: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], about: "positive where the image gets brighter to the right" },
  { id: "h", label: "Horizontal edge", k: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]], about: "positive where the image gets brighter downwards" },
  { id: "d", label: "Diagonal", k: [[0, 1, 1], [-1, 0, 1], [-1, -1, 0]], about: "positive on edges from the bottom-left to the top-right" },
];

const relu2 = (g: Grid) => g.map((r) => r.map((v) => Math.max(0, v)));
const pool2 = (g: Grid) => {
  const n = Math.floor(g.length / 2);
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Math.max(g[2 * i][2 * j], g[2 * i][2 * j + 1], g[2 * i + 1][2 * j], g[2 * i + 1][2 * j + 1])));
};

const FILTER_KERNS: Record<string, Kern> = Object.fromEntries(FILTERS.map((f) => [f.id, { num: f.k, div: 1 }]));
const CNN_PRESETS = [
  { id: "v", label: "Vertical edge", k: FILTER_KERNS.v },
  { id: "h", label: "Horizontal edge", k: FILTER_KERNS.h },
  { id: "d", label: "Diagonal", k: FILTER_KERNS.d },
  { id: "d2", label: "Other diagonal", k: { num: [[1, 1, 0], [1, 0, -1], [0, -1, -1]], div: 1 } },
  { id: "lap", label: "Laplacian", k: { num: [[0, 1, 0], [1, -4, 1], [0, 1, 0]], div: 1 } },
  { id: "dot", label: "Bright spot", k: { num: [[-1, -1, -1], [-1, 8, -1], [-1, -1, -1]], div: 1 } },
];

function featureCode(img: Grid, ks: { label: string; k: Grid }[]) {
  return `${PY_HEAD}
${npArray("image", img)}
filters = [
${ks.map((f) => `    np.array([${f.k.map((r) => `[${r.join(", ")}]`).join(", ")}], dtype=float),   # ${f.label}`).join("\n")}
]

def correlate(x, K):                        # 3 x 3, no padding: 8 x 8 -> 6 x 6
    n = x.shape[0] - 2
    return np.array([[(x[i:i + 3, j:j + 3] * K).sum() for j in range(n)] for i in range(n)])

for K in filters:
    fmap = correlate(image, K)
    relu = np.maximum(fmap, 0)
    pooled = relu.reshape(3, 2, 3, 2).max(axis=(1, 3))   # 2 x 2 max pooling
    print("feature map"); show(fmap)
    print("pooled"); show(pooled)`;
}

export function FeatureMapsOp() {
  const [fid, setFid] = useState("v");
  const inp = useGridEdit(SEVEN, { min: 0, max: 9 });
  const kv = useKernelEdit(FILTER_KERNS.v);
  const kh = useKernelEdit(FILTER_KERNS.h);
  const kd = useKernelEdit(FILTER_KERNS.d);
  const edits: Record<string, KernelEdit> = { v: kv, h: kh, d: kd };
  const filters = FILTERS.map((x) => ({ ...x, k: edits[x.id].k.num, edited: edits[x.id].edited }));
  const img = inp.g;
  const f = filters.find((x) => x.id === fid)!;
  const st = useStepper(36, 0);
  const oy = Math.floor(st.i / 6);
  const ox = st.i % 6;
  const conv = correlate(img, f.k);
  const cur = dotText(
    img.slice(oy, oy + 3).map((r) => r.slice(ox, ox + 3)),
    f.k,
    1,
  );
  const shown = conv.map((r, i) => r.map((v, j) => (i * 6 + j <= st.i ? v : null)));
  const done = st.i === 35;
  const stack = filters.map((x) => {
    const c = correlate(img, x.k);
    const r = relu2(c);
    return { ...x, c, r, p: pool2(r) };
  });
  const cur3 = stack.find((x) => x.id === fid)!;
  const top = argMax(cur3.c);
  const pos = cur3.c.flat().filter((v) => v > 0).length;

  const src = useSource("street");
  const job = useOpsJob({ op: "featuremaps", src: src.src, kernels: filters.map((x) => x.k.flat()) });

  return (
    <OpView
      title="one input, several filters, ReLU, pooling"
      idea={
        <>
          <p>A convolutional layer has many filters. Each filter slides over the same input and gives its own feature map, so 3 filters give 3 maps: a block with 3 channels. ReLU then sets the negative values to 0, and 2 × 2 max pooling halves each map.</p>
          <p>Here the filters are hand-made edge detectors. In a CNN they start random and are learned; the first layer usually ends up with filters much like these.</p>
        </>
      }
      formula={"Y_f = \\operatorname{maxpool}\\big(\\operatorname{ReLU}(I \\star K_f + b_f)\\big), \\quad f = 1, \\dots, C_{\\text{out}}"}
      lessons={[
        { slug: "cnn-architectures", anchor: "channels-and-many-filters", section: "Channels and many filters" },
        { slug: "cnn-architectures", anchor: "stacking-layers-into-a-cnn", section: "Stacking layers into a CNN" },
      ]}
      code={"import torch.nn as nn\nblock = nn.Sequential(\n    nn.Conv2d(1, 3, kernel_size=3),   # 3 filters: 8x8x1 -> 6x6x3\n    nn.ReLU(),\n    nn.MaxPool2d(2),                  # 6x6x3 -> 3x3x3\n)"}
      tryThis={<>Press Play for the vertical-edge filter and watch the left side of the stroke turn positive and the right side negative. After ReLU only the positive side is left. Switch to Horizontal edge: now the top of the bar lights up. Click a number of the filter or the drawing to change it.</>}
      live={{
        numpy: featureCode(img, filters),
        real: `import cv2, numpy as np\ngray = cv2.cvtColor(cv2.imread("street.jpg"), cv2.COLOR_BGR2GRAY).astype(np.float32)\nfilters = [\n${filters.map((x) => `    np.array(${JSON.stringify(x.k)}, np.float32),   # ${x.label}`).join("\n")}\n]\nfor K in filters:\n    fmap = np.maximum(cv2.filter2D(gray, cv2.CV_32F, K), 0)                  # filter, ReLU\n    pooled = cv2.resize(cv2.dilate(fmap, np.ones((2, 2))), None, fx=0.5, fy=0.5, interpolation=cv2.INTER_NEAREST)  # about 2 x 2 max pooling`,
      }}
      numbers={
        <div className="space-y-3">
          <Segmented
            label="Filter"
            value={fid}
            options={FILTERS.map((x) => [x.id, x.label] as const)}
            onChange={(v) => {
              setFid(v);
              st.set(0);
            }}
            data="fm-filter"
          />
          <p className="text-xs text-foreground/70">
            {f.label}: {f.edited ? "your own numbers" : f.about}.
          </p>
          <StepControls st={st} />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>{inp.edited ? "Input 8 × 8 (your drawing)" : "Input 8 × 8 (a 7)"}<EditedBadge on={inp.edited} /></>}>
              <NumGrid grid={img} label="Input" range={[0, 9]} size="sm" cell={(y, x) => (y >= oy && y < oy + 3 && x >= ox && x < ox + 3 ? { ring: WIN } : undefined)} edit={inp.edit} data="fm-input" />
              <GridTools e={inp} label="drawing" data="fm-input" />
            </GridBox>
            <KernelBox key={fid} title={`Filter: ${f.label}`} e={edits[fid]} data="fm-filter" size="sm" presets={CNN_PRESETS} divisor={false} />
            <GridBox title="Feature map 6 × 6">
              <NumGrid grid={shown} label="Feature map" shade="signed" size="sm" cell={(y, x) => (y === oy && x === ox ? { ring: OUT, bold: true } : undefined)} data="fm-conv" />
            </GridBox>
          </div>
          <Arithmetic>
            <span data-fm-text>{cur.text}</span>
          </Arithmetic>
          {(inp.edited || f.edited) && done && (
            <Verdict tone="info" title="Your numbers.">
              <span data-fm-verdict>
                {pos === 0
                  ? `The ${f.label.toLowerCase()} filter gives no positive value on this input, so after ReLU its map is all 0 and pooling keeps 0.`
                  : `The strongest response, ${fmt(top.v)}, is at row ${top.y + 1}, column ${top.x + 1} of the feature map. ${pos} of 36 values are positive and survive ReLU; pooling keeps ${cur3.p.flat().filter((v) => v > 0).length} of 9.`}
              </span>
            </Verdict>
          )}
          <div className={done ? "" : "opacity-60"}>
            <p className="mb-2 text-sm font-semibold">{done ? "The whole layer: 3 filters, ReLU, max pooling" : "The whole layer (finish the feature map, or look ahead)"}</p>
            <div className="max-w-full overflow-x-auto">
              <table className="text-xs">
                <thead className="text-foreground/70">
                  <tr>
                    <th className="pr-3 text-left font-medium">Filter</th>
                    <th className="pr-3 text-left font-medium">Feature map 6 × 6</th>
                    <th className="pr-3 text-left font-medium">ReLU</th>
                    <th className="text-left font-medium">Max pool 2 × 2 → 3 × 3</th>
                  </tr>
                </thead>
                <tbody>
                  {stack.map((x) => (
                    <tr key={x.id} className={x.id === fid ? "" : "opacity-85"}>
                      <td className="py-1 pr-3 align-top font-medium">{x.label}</td>
                      <td className="pr-3 align-top">
                        <NumGrid grid={x.c} label={`${x.label} map`} shade="signed" size="sm" data={`fm-stack-${x.id}`} />
                      </td>
                      <td className="pr-3 align-top">
                        <NumGrid grid={x.r} label={`${x.label} after ReLU`} shade="signed" size="sm" />
                      </td>
                      <td className="align-top">
                        <NumGrid grid={x.p} label={`${x.label} pooled`} shade="signed" size="sm" data={`fm-pool-${x.id}`} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-1 text-xs text-foreground/70">Shapes: 8 × 8 × 1 → 6 × 6 × 3 → ReLU 6 × 6 × 3 → 3 × 3 × 3. Parameters: 3 · 3 · 1 · 3 + 3 = 30, with one bias per filter (0 here).</p>
          </div>
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={src} />
          <JobView state={job} aspect={src.aspect}>
            {({ input: gray, maps }) => (
              <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                <figure className="min-w-0">
                  <ImgCanvas img={gray} label="Input" className="rounded-md border border-border" />
                  <figcaption className="mt-1 text-xs text-foreground/70">
                    Input ({gray.w} × {gray.h} × 1)
                  </figcaption>
                </figure>
                <div className="grid min-w-0 grid-cols-3 gap-2" data-out-canvas>
                  {maps.map((m, i) => (
                    <figure key={FILTERS[i].id} className="min-w-0">
                      <ImgCanvas img={m.relu} label={`${FILTERS[i].label} after ReLU`} className="rounded border border-border" />
                      <ImgCanvas img={m.pool} label={`${FILTERS[i].label} pooled`} pixelated className="mt-1 rounded border border-border" />
                      <figcaption className="mt-1 text-[11px] leading-tight text-foreground/70">
                        {FILTERS[i].label}
                        {filters[i].edited ? " (edited)" : ""}: ReLU, then pooled to {m.pw} × {m.ph}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}
          </JobView>
          <p className="text-xs text-foreground/70">Each column is one channel of the output block. Bright means a strong positive response; after ReLU the negative responses are black.</p>
        </div>
      }
    />
  );
}

// ---------- receptive field and cost ----------

type Layer = { kind: "conv" | "pool"; k: number; s: number };

const PRESETS: Record<string, { label: string; layers: Layer[] }> = {
  three: { label: "3 × 3 conv, 3 × 3 conv, 2 × 2 pool, 3 × 3 conv", layers: [{ kind: "conv", k: 3, s: 1 }, { kind: "conv", k: 3, s: 1 }, { kind: "pool", k: 2, s: 2 }, { kind: "conv", k: 3, s: 1 }] },
  digit: { label: "The digit CNN of lesson 14", layers: [{ kind: "conv", k: 5, s: 1 }, { kind: "pool", k: 2, s: 2 }, { kind: "conv", k: 5, s: 1 }, { kind: "pool", k: 2, s: 2 }] },
  vgg: { label: "Three 3 × 3 convs (VGG)", layers: [{ kind: "conv", k: 3, s: 1 }, { kind: "conv", k: 3, s: 1 }, { kind: "conv", k: 3, s: 1 }] },
};

/** r and the jump j after each layer: r += (k - 1) j, then j *= s. */
function fields(layers: Layer[]) {
  let r = 1;
  let j = 1;
  return layers.map((l) => {
    const before = { r, j };
    r += (l.k - 1) * j;
    j *= l.s;
    return { ...l, before, r, j };
  });
}

const SEP_TIPS: Record<string, string> = {
  k: "The side of the kernel. The weights of a standard layer grow with its square.",
  C: "How many channels come in. Both kinds of layer grow with it.",
  K: "How many filters the layer has. More filters make the standard layer much larger.",
  H: "The side of the feature map. It changes the number of multiplications, not the weights.",
};

export function ReceptiveOp() {
  const [preset, setPreset] = useState<keyof typeof PRESETS>("three");
  const layers = PRESETS[preset].layers;
  const rows = fields(layers);
  const st = useStepper(rows.length + 1, rows.length);
  const shownRows = rows.slice(0, st.i);
  const r = st.i === 0 ? 1 : rows[st.i - 1].r;
  const N = preset === "digit" ? 28 : 12;
  const c = Math.floor((N - r) / 2);

  const [cfg, setCfg] = useState({ k: 3, C: 64, K: 128, H: 56 });
  const std = cfg.k * cfg.k * cfg.C * cfg.K;
  const sep = cfg.k * cfg.k * cfg.C + cfg.C * cfg.K;
  const mStd = std * cfg.H * cfg.H;
  const mSep = sep * cfg.H * cfg.H;
  const num = (key: keyof typeof cfg, label: string, min: number, max: number) => (
    <label className="flex items-center gap-1.5 text-sm">
      <span className="text-foreground/75">{label}</span>
      <Tip text={SEP_TIPS[key]}>
      <input
        type="number"
        min={min}
        max={max}
        value={cfg[key]}
        onChange={(e) => {
          const v = Math.round(Number(e.target.value));
          if (Number.isFinite(v)) setCfg({ ...cfg, [key]: Math.min(max, Math.max(min, v)) });
        }}
        className="w-20 rounded-md border border-border bg-inset px-2 py-1 font-mono text-sm"
        data-sep={key}
      />
      </Tip>
    </label>
  );

  return (
    <OpView
      title="the receptive field, and what a layer costs"
      idea={
        <>
          <p>The receptive field of a value is the patch of the input image it depends on. A 3 × 3 convolution sees 3 × 3 pixels. A second one sees 3 × 3 values of the first map, which cover 5 × 5 pixels. After a 2 × 2 pooling, neighbouring values are 2 pixels apart, so each later kernel step covers 2 pixels: the field grows faster.</p>
          <p>The cost of a layer grows with its channels. A depthwise separable convolution splits the work into a 3 × 3 filter per channel and a 1 × 1 mix of the channels, and needs about 8 to 9 times fewer weights.</p>
        </>
      }
      formula={"r_l = r_{l-1} + (k_l - 1)\\, j_{l-1}, \\qquad j_l = j_{l-1}\\, s_l, \\qquad r_0 = j_0 = 1"}
      lessons={[
        { slug: "cnn-architectures", anchor: "why-depth-helps", section: "Why depth helps" },
        { slug: "cnn-architectures", anchor: "depthwise-separable-convolutions-mobilenet", section: "Depthwise separable convolutions" },
      ]}
      code={"def receptive_field(layers):          # layers: [(k, s), ...]\n    r, j = 1, 1\n    for k, s in layers:\n        r, j = r + (k - 1) * j, j * s\n    return r\nprint(receptive_field([(3, 1), (3, 1), (2, 2), (3, 1)]))   # 10"}
      live={{
        numpy: `layers = [${layers.map((l) => `(${l.k}, ${l.s})`).join(", ")}]   # (kernel, stride): ${layers.map((l) => l.kind).join(", ")}\nr, j = 1, 1\nfor k, s in layers:\n    r, j = r + (k - 1) * j, j * s\n    print("r =", r, " jump =", j)\n\nk, C, K, H = ${cfg.k}, ${cfg.C}, ${cfg.K}, ${cfg.H}\nstd = k * k * C * K\nsep = k * k * C + C * K\nprint("standard", std, "separable", sep, "ratio", round(1 / K + 1 / k**2, 3))`,
        real: `import torch.nn as nn\nstandard = nn.Conv2d(${cfg.C}, ${cfg.K}, ${cfg.k}, padding=${Math.floor(cfg.k / 2)}, bias=False)\nseparable = nn.Sequential(\n    nn.Conv2d(${cfg.C}, ${cfg.C}, ${cfg.k}, padding=${Math.floor(cfg.k / 2)}, groups=${cfg.C}, bias=False),   # depthwise\n    nn.Conv2d(${cfg.C}, ${cfg.K}, 1, bias=False),                                   # pointwise\n)\nprint(sum(p.numel() for p in standard.parameters()), sum(p.numel() for p in separable.parameters()))`,
        realTitle: "PyTorch",
      }}
      tryThis={<>Step through the layers: 3, 5, 6, then 10 after the third convolution. Pick the digit CNN: 5, 6, 14 and 16, the 14 of lesson 14. In the cost table, set K to 64: the ratio becomes 1/64 + 1/9 ≈ 0.127.</>}
      numbers={
        <div className="space-y-3">
          <Segmented
            label="Network"
            value={preset}
            options={Object.entries(PRESETS).map(([id, p]) => [id as keyof typeof PRESETS, p.label] as const)}
            onChange={(v) => {
              setPreset(v);
              st.set(PRESETS[v].layers.length);
            }}
            data="rf-preset"
          />
          <StepControls st={st} label="Layers" describe={(i) => (i === 0 ? "Before any layer, one pixel sees itself: r = 1." : `After layer ${i}: r = ${rows[i - 1].r}.`)} />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={`The input, ${N} × ${N}: the field of one value`}>
              <NumGrid
                grid={Array.from({ length: N }, () => Array(N).fill(null))}
                label="Receptive field on the input"
                shade="none"
                size="sm"
                cell={(y, x) => (y >= c && y < c + r && x >= c && x < c + r ? { ring: WIN } : { dim: true })}
                data="rf-grid"
              />
            </GridBox>
            <div className="min-w-0 max-w-full overflow-x-auto">
              <table className="text-sm" data-rf-table>
                <thead className="text-xs text-foreground/70">
                  <tr>
                    <th className="pr-3 text-left font-medium">Layer</th>
                    <th className="pr-3 text-left font-medium">r = r + (k − 1) · j</th>
                    <th className="text-left font-medium">jump j</th>
                  </tr>
                </thead>
                <tbody className="font-mono text-xs">
                  {shownRows.map((l, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="py-1 pr-3 font-sans">
                        {l.kind === "conv" ? `${l.k} × ${l.k} conv` : `${l.k} × ${l.k} pool`}, stride {l.s}
                      </td>
                      <td className="pr-3" data-rf={l.r}>
                        {l.before.r} + ({l.k} − 1) · {l.before.j} = <b>{l.r}</b>
                      </td>
                      <td>
                        {l.before.j} · {l.s} = {l.j}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="space-y-2 rounded-lg border border-border p-3" data-sep-calc>
            <p className="text-sm font-semibold">Standard or depthwise separable convolution?</p>
            <div className="flex flex-wrap gap-3">
              {num("k", "kernel k", 1, 7)}
              {num("C", "in channels C", 1, 1024)}
              {num("K", "out channels K", 1, 1024)}
              {num("H", "map size H = W", 1, 512)}
            </div>
            <Arithmetic data="sep">
              <div data-sep-std={std}>
                Standard weights: {cfg.k} · {cfg.k} · {cfg.C} · {cfg.K} = <b>{std.toLocaleString("en-US")}</b>
              </div>
              <div data-sep-sep={sep}>
                Separable weights: {cfg.k} · {cfg.k} · {cfg.C} + {cfg.C} · {cfg.K} = <b>{sep.toLocaleString("en-US")}</b>
              </div>
              <div>
                Multiplications on {cfg.H} × {cfg.H}: {mStd.toLocaleString("en-US")} against {mSep.toLocaleString("en-US")}, {fmt(mStd / mSep, 1)} times fewer
              </div>
              <div>
                Ratio 1/K + 1/k² = 1/{cfg.K} + 1/{cfg.k * cfg.k} = {fmt(1 / cfg.K + 1 / (cfg.k * cfg.k), 3)}
              </div>
            </Arithmetic>
            {cfg.k === 3 && cfg.C === 64 && cfg.K === 128 && (
              <Verdict tone="good" title="Lesson 14's layer.">
                73,728 weights against 8,768, and about 8.4 times fewer multiplications on a 56 × 56 map.
              </Verdict>
            )}
          </div>
        </div>
      }
    />
  );
}
