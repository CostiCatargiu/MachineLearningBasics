"use client";

import { useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { ImgCanvas } from "../../demos/opencv/ImgCanvas";
import { Slider } from "./ui";
import { Arithmetic, EditedBadge, GridBox, GridTools, NumGrid, OUT, OpView, Segmented, StepControls, Tip, Verdict, WIN, useGridEdit, useStepper } from "./ui";
import { argMax, fmt, outSize, sameGrid, windowAt } from "./grid";
import { PY_HEAD, npArray } from "./code";
import type { Grid } from "./grid";
import { SourcePicker, useSource } from "./source";
import { SCALES } from "./compute";
import { JobView, useOpsJob } from "./useOpsJob";

/** An 8 x 8 image with two plus signs (a bright one, and a fainter one at an odd position) on a dark background. */
const SCENE: Grid = [
  [1, 1, 2, 1, 1, 1, 1, 1],
  [1, 2, 9, 2, 1, 1, 1, 2],
  [1, 9, 9, 9, 1, 1, 1, 1],
  [2, 1, 9, 1, 1, 1, 2, 1],
  [1, 1, 1, 1, 6, 1, 1, 1],
  [1, 2, 1, 6, 6, 6, 1, 1],
  [1, 1, 1, 1, 6, 1, 1, 2],
  [1, 2, 1, 1, 1, 1, 1, 1],
];
const TEMPLATE: Grid = [
  [0, 9, 0],
  [9, 9, 9],
  [0, 9, 0],
];

function ncc(win: Grid, t: Grid) {
  const a = win.flat();
  const b = t.flat();
  const ma = a.reduce((s, v) => s + v, 0) / a.length;
  const mb = b.reduce((s, v) => s + v, 0) / b.length;
  let num = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    na += (a[i] - ma) ** 2;
    nb += (b[i] - mb) ** 2;
  }
  const den = Math.sqrt(na) * Math.sqrt(nb);
  return { ma, mb, num, na: Math.sqrt(na), nb: Math.sqrt(nb), score: den > 0 ? num / den : 0 };
}

const TEMPLATES: { id: string; label: string; g: Grid }[] = [
  { id: "plus", label: "Plus", g: TEMPLATE },
  { id: "cross", label: "Cross (×)", g: [[9, 0, 9], [0, 9, 0], [9, 0, 9]] },
  { id: "square", label: "Square ring", g: [[9, 9, 9], [9, 0, 9], [9, 9, 9]] },
  { id: "diag", label: "Diagonal", g: [[9, 0, 0], [0, 9, 0], [0, 0, 9]] },
  { id: "dot", label: "Bright dot", g: [[0, 0, 0], [0, 9, 0], [0, 0, 0]] },
];

/** The NCC score of every window, the same as the grid shows. */
function scoresOf(img: Grid, t: Grid, stride: number) {
  const on = outSize(img.length, 3, 0, stride);
  return Array.from({ length: on }, (_, i) => Array.from({ length: on }, (_, j) => ncc(windowAt(img, i * stride, j * stride, 3), t).score));
}

function slidingCode(img: Grid, t: Grid, stride: number) {
  return `${PY_HEAD}
${npArray("image", img)}
${npArray("template", t)}
stride = ${stride}

def ncc(w, t):
    # normalized cross-correlation: 1 = same pattern, whatever the brightness and contrast
    a, b = w - w.mean(), t - t.mean()
    den = np.sqrt((a * a).sum()) * np.sqrt((b * b).sum())
    return (a * b).sum() / den if den > 0 else 0.0

n = (image.shape[0] - 3) // stride + 1          # positions per side
scores = np.zeros((n, n))
for i in range(n):
    for j in range(n):
        w = image[i * stride:i * stride + 3, j * stride:j * stride + 3]
        scores[i, j] = ncc(w, template)
show(scores)
i, j = np.unravel_index(scores.argmax(), scores.shape)
print("best", round(scores.max(), 2), "at row", i + 1, "column", j + 1)`;
}

export function SlidingOp({ choice, pos }: { choice?: string; pos?: number }) {
  const [stride, setStride] = useState<1 | 2>(choice === "stride2" ? 2 : 1);
  const img = useGridEdit(SCENE, { min: 0, max: 9 });
  const tpl = useGridEdit(TEMPLATE, { min: 0, max: 9 });
  const scene = img.g;
  const template = tpl.g;
  const on = outSize(8, 3, 0, stride);
  const st = useStepper(on * on, pos ?? 0);
  const oy = Math.floor(st.i / on);
  const ox = st.i % on;
  const wy = oy * stride;
  const wx = ox * stride;
  const win = windowAt(scene, wy, wx, 3);
  const cur = ncc(win, template);
  const scores = scoresOf(scene, template, stride);
  const shown = scores.map((r, i) => r.map((v, j) => (i * on + j <= st.i ? v : null)));
  const top = argMax(scores);
  const best = top.v;
  const lesson = !img.edited && !tpl.edited;
  const flatTpl = ncc(template, template).nb === 0;
  const verdictText = (() => {
    if (lesson) return stride === 1 ? "Both plus signs score 1, the bright one and the faint one; every other window stays below 0.5." : "With stride 2 the window never lands exactly on either plus, so no score comes close to 1: a coarse stride can miss small objects.";
    if (flatTpl) return "Every number of the template is the same, so it has no pattern: NCC divides by 0 and the page shows 0 for every window. Give the template at least two different numbers.";
    const where = `at row ${top.y + 1}, column ${top.x + 1}${stride > 1 ? ` (the window's top-left cell is row ${top.y * stride + 1}, column ${top.x * stride + 1} of the image)` : ""}`;
    const near = scores.flat().filter((v) => v >= 0.9).length;
    const ties = top.ties > 1 ? ` ${top.ties} windows share this score; the first one, row by row, is ${where}.` : ` The best window is ${where}.`;
    const quality = best >= 0.999 ? "A window matches the template exactly, up to brightness and contrast." : best >= 0.9 ? "A window comes close to the template." : best >= 0.5 ? "No window matches well: the best one only looks a bit like the template." : "No window looks like the template.";
    return `${quality}${ties} ${near} of ${on * on} windows score 0.9 or more.`;
  })();
  return (
    <OpView
      title="the sliding-window search"
      idea={
        <>
          <p>A window of fixed size moves over the image with a stride. At each position something scores the window: here a template match, in classic detectors a HOG feature and a classifier. High scores mark the object; the scores of all positions form a heat map.</p>
          <p>Objects come in many sizes, so the search runs again on smaller copies of the image (an image pyramid). The count of windows, and so the cost, adds up fast. That is why modern detectors run one CNN once over the image instead.</p>
        </>
      }
      formula={"\\text{NCC} = \\frac{\\sum (w - \\bar w)(t - \\bar t)}{\\sqrt{\\sum (w - \\bar w)^2}\\,\\sqrt{\\sum (t - \\bar t)^2}} \\in [-1, 1], \\qquad n_x = \\frac{W - w}{s} + 1"}
      lessons={[
        { slug: "object-detection", anchor: "where-to-look-sliding-windows-and-anchors", section: "Where to look: sliding windows and anchors" },
        { slug: "filters-and-features", anchor: "haar-features-and-the-viola-jones-face-detector", section: "Haar features and the Viola-Jones face detector" },
      ]}
      code={"import cv2\nscores = cv2.matchTemplate(gray, template, cv2.TM_CCOEFF_NORMED)\n_, best, _, (x, y) = cv2.minMaxLoc(scores)\n# windows: ((W - w) // s + 1) * ((H - h) // s + 1)"}
      tryThis={<>Press Play: the score reaches 1 on the bright plus, and also 1 on the fainter one, because NCC ignores brightness and contrast. Switch to stride 2: there are 9 positions instead of 36, the window never lands on either plus and the best score drops to 0.32 (with the lesson&apos;s example). Then click a number of the template or the image to change it.</>}
      live={{
        numpy: slidingCode(scene, template, stride),
        real: "import cv2\n# gray: the photo as a grey image, template: a patch of it (or your 3 x 3 grid, enlarged)\nscores = cv2.matchTemplate(gray, template, cv2.TM_CCOEFF_NORMED)\nscores = scores[::stride, ::stride]          # the stride of the search\n_, best, _, (x, y) = cv2.minMaxLoc(scores)",
      }}
      numbers={
        <div className="space-y-3">
          <Segmented
            label="Stride"
            value={String(stride) as "1" | "2"}
            options={[["1", "1"], ["2", "2"]] as const}
            onChange={(v) => {
              setStride(Number(v) as 1 | 2);
              st.set(0);
            }}
            data="sw-stride"
          />
          <StepControls st={st} label="Window" />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>Image 8 × 8<EditedBadge on={img.edited} /></>}>
              <NumGrid grid={scene} label="Image" range={[0, 9]} cell={(y, x) => (y >= wy && y < wy + 3 && x >= wx && x < wx + 3 ? { ring: WIN } : undefined)} edit={img.edit} data="sw-input" />
              <GridTools e={img} label="image" data="sw-input" />
            </GridBox>
            <GridBox title={<>Template 3 × 3<EditedBadge on={tpl.edited} /></>}>
              <NumGrid grid={template} label="Template" range={[0, 9]} edit={tpl.edit} data="sw-template" />
              <div className="mt-1 flex max-w-56 flex-wrap items-center gap-1 text-xs">
                {TEMPLATES.map((t) => (
                  <Tip key={t.id} text={`Load the ${t.label.toLowerCase()} template.`}>
                  <button
                    type="button"
                    aria-pressed={sameGrid(t.g, template)}
                    onClick={() => tpl.set(t.g)}
                    className={`rounded-md px-1.5 py-0.5 ${sameGrid(t.g, template) ? "bg-accent text-white" : "bg-soft text-foreground/85 hover:bg-soft-strong"}`}
                    data-sw-tpl={t.id}
                  >
                    {t.label}
                  </button>
                  </Tip>
                ))}
              </div>
              <GridTools e={tpl} label="template" data="sw-template" />
            </GridBox>
            <GridBox title={`Scores ${on} × ${on}`} note={`(8 − 3) / ${stride} + 1 = ${on} positions per side`}>
              <NumGrid grid={shown} label="Score per position" shade="signed" cell={(y, x) => (y === oy && x === ox ? { ring: OUT, bold: true } : undefined)} data="sw-scores" />
            </GridBox>
          </div>
          <Arithmetic>
            <div>
              Window mean {fmt(cur.ma)}, template mean {fmt(cur.mb)}
            </div>
            <div data-sw-score={fmt(cur.score)}>
              NCC = Σ(w − {fmt(cur.ma)})(t − {fmt(cur.mb)}) / ({fmt(cur.na)} · {fmt(cur.nb)}) = {fmt(cur.num)} / {fmt(cur.na * cur.nb)} = <b>{fmt(cur.score)}</b>
            </div>
          </Arithmetic>
          {st.i === st.count - 1 && (
            <Verdict tone="info" title={`Best score ${fmt(best)}.`}>
              <span data-sw-verdict>{verdictText}</span>
            </Verdict>
          )}
          <WindowCount />
        </div>
      }
      image={<SlidingImage gridTpl={template} />}
    />
  );
}

/** Lesson 16's count of windows on a 640 x 480 image, editable. */
function WindowCount() {
  const [W, setW] = useState(640);
  const [H, setH] = useState(480);
  const [s, setS] = useState(8);
  const sizes: [number, number][] = [
    [64, 128],
    [32, 64],
    [128, 256],
  ];
  const rows = sizes.map(([w, h]) => {
    const nx = Math.max(0, Math.floor((W - w) / s) + 1);
    const ny = Math.max(0, Math.floor((H - h) / s) + 1);
    return { w, h, nx, ny, n: nx * ny };
  });
  const total = rows.reduce((a, r) => a + r.n, 0);
  const field = (label: string, v: number, set: (n: number) => void, min: number, max: number, key: string) => (
    <label className="flex items-center gap-1.5 text-sm">
      <span className="text-foreground/75">{label}</span>
      <Tip text={key === "s" ? "How many pixels the window moves per step. Doubling it gives about 4 times fewer windows." : "The size of the photo. A larger photo has many more windows to check."}>
        <input type="number" min={min} max={max} value={v} onChange={(e) => set(Math.min(max, Math.max(min, Math.round(Number(e.target.value)) || min)))} className="w-20 rounded-md border border-border bg-inset px-2 py-1 font-mono text-sm" data-wc={key} />
      </Tip>
    </label>
  );
  return (
    <div className="space-y-2 rounded-lg border border-border p-3" data-window-count>
      <p className="text-sm font-semibold">How many windows? (lesson 16)</p>
      <div className="flex flex-wrap gap-3">
        {field("image width", W, setW, 64, 4000, "W")}
        {field("height", H, setH, 64, 4000, "H")}
        {field("stride", s, setS, 1, 64, "s")}
      </div>
      <div className="font-mono text-xs leading-relaxed">
        {rows.map((r) => (
          <div key={r.w}>
            {r.w} × {r.h}: ({W} − {r.w}) / {s} + 1 = {r.nx} across, ({H} − {r.h}) / {s} + 1 = {r.ny} down: <b>{r.n.toLocaleString("en-US")}</b>
          </div>
        ))}
        <div className="mt-1" data-wc-total={total}>
          Total <b>{total.toLocaleString("en-US")}</b> windows. At 5 ms per window: {fmt(total * 0.005, 1)} s per image, for one aspect ratio only.
        </div>
      </div>
    </div>
  );
}


function SlidingImage({ gridTpl }: { gridTpl: Grid }) {
  const src = useSource("coins");
  const [tplAt, setTplAt] = useState<{ x: number; y: number } | null>(null);
  const [size, setSize] = useState(24);
  const [stride, setStride] = useState(2);
  const [thr, setThr] = useState(0.6);
  const [scale, setScale] = useState(0);
  const [from, setFrom] = useState<"photo" | "grid">("photo");
  const job = useOpsJob({ op: "sliding", src: src.src, tplAt, size, stride, thr, scale, ...(from === "grid" ? { tpl3: gridTpl.flat() } : {}) });
  const pick = (e: ReactPointerEvent<HTMLDivElement>, gw: number, gh: number) => {
    const r = e.currentTarget.getBoundingClientRect();
    setTplAt({ x: Math.round(((e.clientX - r.left) / r.width) * gw), y: Math.round(((e.clientY - r.top) / r.height) * gh) });
    setFrom("photo");
  };

  return (
    <div className="space-y-2">
      <SourcePicker src={src} />
      <Segmented label="Template" value={from} options={[["photo", "A patch of the photo"], ["grid", "The 3 × 3 grid above, enlarged"]] as const} onChange={setFrom} data="sw-from" />
      <p className="text-xs text-foreground/70">
        {from === "photo"
          ? "Click the photo to choose the template (orange): the search looks for windows that look like it."
          : `Each number of the 3 × 3 template becomes a block of about ${Math.round(size / 3)} × ${Math.round(size / 3)} pixels. Edit the template above and the search runs again.`}{" "}
        Green boxes are the local maxima of the score above the threshold, drawn back at full size.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Slider label="Template size" value={size} min={12} max={48} step={2} onChange={setSize} format={(v) => `${v} px`} />
        <Slider label="Stride" value={stride} min={1} max={8} step={1} onChange={setStride} format={(v) => `${v} px`} />
        <Slider label="Score threshold" value={thr} min={0.3} max={0.95} step={0.01} onChange={setThr} format={(v) => v.toFixed(2)} />
      </div>
      <Segmented label="Pyramid level" value={String(scale) as "0" | "1" | "2"} options={SCALES.map((s, i) => [String(i) as "0" | "1" | "2", `${s * 100} %`] as const)} onChange={(v) => setScale(Number(v))} data="sw-scale" />
      <JobView state={job} aspect={src.aspect}>
        {(d) => (
          <div className="space-y-2">
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <figure className="min-w-0">
                <div className="cursor-crosshair" onPointerDown={(e) => pick(e, d.gw, d.gh)}>
                  <ImgCanvas img={d.marked} label="Photo with the template and the detections" className="rounded-md border border-border" />
                </div>
                <figcaption className="mt-1 text-xs text-foreground/70">
                  {d.found} detections at the {SCALES[scale] * 100} % level (searched on {d.lw} × {d.lh})
                </figcaption>
              </figure>
              <figure className="min-w-0" data-out-canvas>
                <ImgCanvas img={d.heat} label="Heat map of scores" pixelated className="rounded-md border border-border" />
                <figcaption className="mt-1 text-xs text-foreground/70">
                  Score of every window position, from 0 (dark) to 1 (yellow): {d.mw} × {d.mh} = {(d.mw * d.mh).toLocaleString("en-US")} windows
                </figcaption>
              </figure>
            </div>
            <p className="text-xs text-foreground/70" data-sw-total={d.allWindows}>
              All three pyramid levels together: {d.allWindows.toLocaleString("en-US")} windows for one template size. At a smaller level the same template covers a larger part of the scene, so it finds larger objects.
            </p>
          </div>
        )}
      </JobView>
    </div>
  );
}
