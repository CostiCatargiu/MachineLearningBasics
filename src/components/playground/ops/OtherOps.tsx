"use client";

import { useState } from "react";
import { ImgCanvas } from "../../demos/opencv/ImgCanvas";
import type { Img } from "../../demos/opencv/imgproc";
import { Slider } from "./ui";
import { Arithmetic, Bars, EditedBadge, GridBox, GridTools, NumGrid, OUT, OpView, Segmented, StepControls, Tip, Verdict, WIN, useGridEdit, useStepper } from "./ui";
import { PY_HEAD, npArray } from "./code";
import { fmt } from "./grid";
import type { Grid } from "./grid";
import { SourcePicker, useSource } from "./source";
import { JobView, useOpsJob } from "./useOpsJob";

function Pair({ a, b, la, lb, pixelated }: { a: Img; b: Img; la: string; lb: string; pixelated?: boolean }) {
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      <figure className="min-w-0">
        <ImgCanvas img={a} label={la} pixelated={pixelated} className="rounded-md border border-border" />
        <figcaption className="mt-1 text-xs text-foreground/70">{la}</figcaption>
      </figure>
      <figure className="min-w-0" data-out-canvas>
        <ImgCanvas img={b} label={lb} pixelated={pixelated} className="rounded-md border border-border" />
        <figcaption className="mt-1 text-xs text-foreground/70">{lb}</figcaption>
      </figure>
    </div>
  );
}

// ---------- histogram equalization ----------

/** A dull 4 x 4 image with 8 grey levels (0..7): everything bunched between 2 and 4. */
const DULL: Grid = [
  [2, 3, 3, 2],
  [3, 4, 4, 3],
  [3, 4, 4, 3],
  [2, 3, 3, 2],
];

export function HistOp() {
  const L = 8;
  const n = 16;
  const inp = useGridEdit(DULL, { min: 0, max: 7 });
  const D = inp.g;
  const counts = Array(L).fill(0);
  for (const v of D.flat()) counts[v]++;
  const cdf: number[] = [];
  counts.reduce((a, c, i) => (cdf[i] = a + c), 0);
  const cmin = cdf.find((c) => c > 0)!;
  // one level only: cdf_min = N, so every pixel maps to 0 (OpenCV keeps the image as it is)
  const map = cdf.map((c) => (n === cmin ? 0 : Math.round(((c - cmin) / (n - cmin)) * (L - 1))));
  const levels = counts.map((c, i) => i).filter((i) => counts[i] > 0);
  const st = useStepper(levels.length, 99);
  const shownLevels = levels.slice(0, st.i + 1);
  const outGrid = D.map((r) => r.map((v) => (shownLevels.includes(v) ? map[v] : null)));
  const lv = levels[st.i];

  const src = useSource("night");
  const job = useOpsJob({ op: "histogram", src: src.src });

  return (
    <OpView
      title="histogram equalization"
      idea={<p>The histogram counts the pixels at each brightness. A dull photo uses only part of the range. Equalization maps each level through the cumulative histogram, so the levels spread over the whole range and the cumulative histogram becomes a straight line.</p>}
      formula={"v' = \\operatorname{round}\\!\\left(\\frac{\\mathrm{cdf}(v) - \\mathrm{cdf}_{\\min}}{N - \\mathrm{cdf}_{\\min}} \\cdot (L - 1)\\right)"}
      lessons={[{ slug: "opencv-image-processing", anchor: "filtering-and-contrast", section: "Filtering and contrast" }]}
      code={"import cv2\nhist = cv2.calcHist([gray], [0], None, [256], [0, 256])\neq = cv2.equalizeHist(gray)\nclahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(gray)"}
      tryThis={<>The 4 × 4 image has only levels 2, 3 and 4 of 0 to 7. Step through them: 2 goes to 0, 3 to 5 and 4 to 7 (with the lesson&apos;s example). On the night photo, compare the two histograms: the equalized one spreads over the whole range, and the noise becomes visible too. Click a number of the image to change it.</>}
      live={{
        numpy: `${PY_HEAD}\n${npArray("image", D, "int")}\nL, N = 8, image.size                          # 8 grey levels, 16 pixels\ncounts = np.bincount(image.ravel(), minlength=L)\ncdf = counts.cumsum()\ncmin = cdf[cdf > 0][0]\nmapping = np.floor((cdf - cmin) / max(N - cmin, 1) * (L - 1) + 0.5).astype(int)   # round halves up\nprint("counts ", counts)\nprint("cdf    ", cdf)\nprint("mapping", mapping)\nshow(mapping[image])`,
        real: "import cv2\neq = cv2.equalizeHist(gray)\nclahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(gray)",
      }}
      numbers={
        <div className="space-y-3">
          <StepControls st={st} label="Grey level" />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>Image 4 × 4, levels 0 to 7<EditedBadge on={inp.edited} /></>}>
              <NumGrid grid={D} label="Image" range={[0, 7]} cell={(y, x) => (D[y][x] === lv ? { ring: WIN } : undefined)} edit={inp.edit} data="hist-input" />
              <GridTools e={inp} label="image" data="hist-input" />
            </GridBox>
            <GridBox title="Equalized">
              <NumGrid grid={outGrid} label="Equalized" range={[0, 7]} cell={(y, x) => (D[y][x] === lv ? { ring: OUT, bold: true } : undefined)} data="hist-output" />
            </GridBox>
            <div className="max-w-full overflow-x-auto">
              <table className="font-mono text-xs">
                <tbody>
                  {[
                    ["level v", counts.map((_, i) => i)],
                    ["count", counts],
                    ["cdf(v)", cdf],
                    ["v'", map.map((m, i) => (counts[i] ? m : "·"))],
                  ].map(([name, row]) => (
                    <tr key={name as string}>
                      <td className="pr-2 font-sans text-foreground/70">{name as string}</td>
                      {(row as (number | string)[]).map((v, i) => (
                        <td key={i} className={`px-1.5 text-center ${i === lv ? "font-bold text-accent-2" : ""}`}>
                          {v}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Arithmetic>
            <span data-hist-text>
              {n === cmin ? (
                <>
                  Level {lv}: every pixel has this level, so cdf − cdf_min is 0 for every pixel and N − cdf_min = 0: there is nothing to spread. The page maps it to <b>0</b>.
                </>
              ) : (
                <>
                  Level {lv}: cdf = {cdf[lv]}, round(({cdf[lv]} − {cmin}) / ({n} − {cmin}) · 7) = round({fmt(((cdf[lv] - cmin) / (n - cmin)) * 7)}) = <b>{map[lv]}</b>
                </>
              )}
            </span>
          </Arithmetic>
          {inp.edited && st.i === st.count - 1 && (
            <Verdict tone="info" title="Your numbers.">
              <span data-hist-verdict>
                The image used levels {levels[0]} to {levels[levels.length - 1]}; after equalization it uses {Math.min(...levels.map((l) => map[l]))} to {Math.max(...levels.map((l) => map[l]))}.
              </span>
            </Verdict>
          )}
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={src} />
          <JobView state={job} aspect={src.aspect}>
            {({ input: gray, eq, hIn, hOut }) => (
              <div className="space-y-2">
                <Pair a={gray} b={eq} la={`Input (${gray.w} × ${gray.h})`} lb="cv2.equalizeHist" />
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-foreground/70">Histogram before</p>
                    <Bars values={hIn} label="Histogram before" height={60} data="hist-before" />
                  </div>
                  <div>
                    <p className="text-xs text-foreground/70">Histogram after</p>
                    <Bars values={hOut} label="Histogram after" height={60} data="hist-after" />
                  </div>
                </div>
              </div>
            )}
          </JobView>
        </div>
      }
    />
  );
}

// ---------- thresholds and Otsu ----------

/** 16 pixels of two groups: a dark background near 2 and bright objects near 6. */
const TWO: Grid = [
  [1, 2, 2, 6],
  [2, 3, 6, 7],
  [1, 2, 5, 6],
  [2, 2, 3, 7],
];

function between(vals: number[], t: number) {
  const a = vals.filter((v) => v <= t);
  const b = vals.filter((v) => v > t);
  if (!a.length || !b.length) return { w0: a.length / vals.length, w1: b.length / vals.length, m0: 0, m1: 0, s: 0 };
  const m0 = a.reduce((s, v) => s + v, 0) / a.length;
  const m1 = b.reduce((s, v) => s + v, 0) / b.length;
  const w0 = a.length / vals.length;
  const w1 = 1 - w0;
  return { w0, w1, m0, m1, s: w0 * w1 * (m0 - m1) ** 2 };
}

export function ThresholdOp() {
  const inp = useGridEdit(TWO, { min: 0, max: 7 });
  const I = inp.g;
  const vals = I.flat();
  const st = useStepper(7, 2);
  const t = st.i + 1;
  const all = Array.from({ length: 7 }, (_, i) => between(vals, i + 1).s);
  const bestT = all.indexOf(Math.max(...all)) + 1;
  const ties = all.map((v, i) => i + 1).filter((tt) => tt !== bestT && Math.abs(all[tt - 1] - all[bestT - 1]) < 1e-12);
  const b = between(vals, t);
  const bin = I.map((r) => r.map((v) => (v > t ? 1 : 0)));

  const src = useSource("document");
  const [fixed, setFixed] = useState<number | null>(null);
  const job = useOpsJob({ op: "threshold", src: src.src, fixed });
  // Otsu's choice comes with the result of the image job (it needs the photo's histogram)
  const ot = job.done?.ot ?? null;
  const T = fixed ?? ot;

  return (
    <OpView
      title="thresholds and Otsu's method"
      idea={<p>A threshold turns a grey image into black and white: above t is white, the rest black. Otsu&apos;s method picks t by itself: it tries every t and keeps the one where the two groups are best separated, measured by the between-class variance.</p>}
      formula={"\\sigma_B^2(t) = w_0(t)\\, w_1(t)\\, \\big(\\mu_0(t) - \\mu_1(t)\\big)^2"}
      lessons={[{ slug: "opencv-image-processing", anchor: "thresholds-and-morphology", section: "Thresholds and morphology" }]}
      code={"import cv2\n_, fixed = cv2.threshold(gray, 128, 255, cv2.THRESH_BINARY)\nt, auto = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)"}
      tryThis={<>Step t from 1 to 7 and watch the between-class variance: it peaks at t = {bestT}{inp.edited ? "" : ", which splits the dark background from the bright objects"}. On the document, drag the threshold away from Otsu&apos;s value and watch the shadow turn black. Click a number of the image to change it.</>}
      live={{
        numpy: `${PY_HEAD}\n${npArray("image", I, "int")}\nv = image.ravel()\nfor t in range(1, 8):\n    a, b = v[v <= t], v[v > t]\n    if len(a) == 0 or len(b) == 0:\n        print("t", t, "variance 0"); continue\n    w0, w1 = len(a) / len(v), len(b) / len(v)\n    s = w0 * w1 * (a.mean() - b.mean()) ** 2      # between-class variance\n    print("t", t, "variance", round(s, 3))\nprint("binary at t = ${t}"); show((image > ${t}).astype(int))`,
        real: "import cv2\n_, fixed = cv2.threshold(gray, 128, 255, cv2.THRESH_BINARY)\nt, auto = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)",
      }}
      numbers={
        <div className="space-y-3">
          <StepControls st={st} label="Threshold t =" describe={(i) => `t = ${i + 1}: values above ${i + 1} become 1.`} />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>Image 4 × 4<EditedBadge on={inp.edited} /></>}>
              <NumGrid grid={I} label="Image" range={[0, 7]} cell={(y, x) => (I[y][x] > t ? { ring: WIN } : undefined)} edit={inp.edit} data="th-input" />
              <GridTools e={inp} label="image" data="th-input" />
            </GridBox>
            <GridBox title={`Binary, t = ${t}`}>
              <NumGrid grid={bin} label="Binary" range={[0, 1]} data="th-output" />
            </GridBox>
            <GridBox title="Between-class variance for each t">
              <div className="w-56">
                <Bars values={all} labels={all.map((_, i) => String(i + 1))} highlight={st.i} label="Between-class variance" height={70} data="th-var" />
              </div>
            </GridBox>
          </div>
          <Arithmetic>
            <span data-th-text>
              w0 = {fmt(b.w0, 4)}, w1 = {fmt(b.w1, 4)}, μ0 = {fmt(b.m0, 3)}, μ1 = {fmt(b.m1, 3)}: σB² = {fmt(b.w0, 4)} · {fmt(b.w1, 4)} · ({fmt(b.m0, 3)} − {fmt(b.m1, 3)})² = <b>{fmt(b.s, 3)}</b>
            </span>
          </Arithmetic>
          {t === bestT && (
            <Verdict tone="good" title={all[bestT - 1] === 0 ? "No split." : `Otsu picks t = ${bestT}.`}>
              <span data-th-verdict>
                {!inp.edited
                  ? "No threshold separates the two groups better. t = 4 gives the same split, because no pixel has the value 4; OpenCV keeps the first one."
                  : all[bestT - 1] === 0
                    ? "Every threshold from 1 to 7 puts all pixels in one group, so the between-class variance is 0 everywhere."
                    : `No threshold separates the two groups better.${ties.length ? ` t = ${ties.join(" and ")} give${ties.length === 1 ? "s" : ""} the same variance; OpenCV keeps the first one.` : ""}`}
              </span>
            </Verdict>
          )}
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={src} />
          <Slider
            label={ot === null ? "Threshold" : fixed === null ? `Threshold (Otsu: ${ot})` : `Threshold (Otsu would pick ${ot})`}
            value={T ?? 128}
            min={0}
            max={255}
            step={1}
            onChange={setFixed}
            format={(v) => (T === null ? "…" : String(v))}
          />
          {fixed !== null && (
            <Tip text="Let Otsu's method pick the threshold again from the histogram.">
              <button type="button" className="rounded-md border border-border bg-soft px-2.5 py-1 text-xs hover:bg-soft-strong" onClick={() => setFixed(null)}>
                Back to Otsu
              </button>
            </Tip>
          )}
          <JobView state={job} aspect={src.aspect}>
            {({ input: gray, out, hist, t }) => (
              <div className="space-y-2">
                <Pair a={gray} b={out} la={`Input (${gray.w} × ${gray.h})`} lb={`Threshold at ${t}`} />
                <div className="max-w-md">
                  <Bars values={hist} highlight={t} label="Histogram with the threshold" height={60} data="th-hist" />
                </div>
              </div>
            )}
          </JobView>
        </div>
      }
    />
  );
}

// ---------- morphology ----------

const SHAPE: Grid = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 1, 1, 0, 0, 0, 1, 0],
  [0, 1, 1, 1, 0, 0, 0, 0, 0],
  [0, 1, 1, 1, 1, 1, 1, 0, 0],
  [0, 1, 1, 0, 1, 1, 1, 0, 0],
  [0, 1, 1, 1, 1, 1, 1, 0, 0],
  [0, 0, 0, 0, 1, 1, 1, 0, 0],
  [0, 0, 1, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
];

type MOp = "erode" | "dilate" | "open" | "close";

const SQUARE3: Grid = [
  [1, 1, 1],
  [1, 1, 1],
  [1, 1, 1],
];

/** Erosion or dilation with a 3 x 3 element (the cells set to 1). An empty element leaves the image as it is. */
function morph3(g: Grid, op: "erode" | "dilate", el: Grid = SQUARE3): Grid {
  const n = g.length;
  return g.map((r, y) =>
    r.map((v, x) => {
      const vals: number[] = [];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (el[a + 1][b + 1]) vals.push(y + a >= 0 && y + a < n && x + b >= 0 && x + b < n ? g[y + a][x + b] : op === "erode" ? 1 : 0);
      if (!vals.length) return v;
      return op === "erode" ? Math.min(...vals) : Math.max(...vals);
    }),
  );
}

export function MorphOp({ choice }: { choice?: string }) {
  const [op, setOp] = useState<MOp>(["erode", "dilate", "open", "close"].includes(choice ?? "") ? (choice as MOp) : "erode");
  const inp = useGridEdit(SHAPE, { min: 0, max: 1 });
  const el = useGridEdit(SQUARE3, { min: 0, max: 1 });
  const S = inp.g;
  const E = el.g;
  const first: "erode" | "dilate" = op === "erode" || op === "open" ? "erode" : "dilate";
  const second: "erode" | "dilate" | null = op === "open" ? "dilate" : op === "close" ? "erode" : null;
  const mid = morph3(S, first, E);
  const final = second ? morph3(mid, second, E) : mid;
  const st = useStepper(81, 40);
  const y = Math.floor(st.i / 9);
  const x = st.i % 9;
  const win: number[] = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (E[a + 1][b + 1]) win.push(y + a >= 0 && y + a < 9 && x + b >= 0 && x + b < 9 ? S[y + a][x + b] : first === "erode" ? 1 : 0);
  const emptyEl = win.length === 0;
  const shown = mid.map((r, i) => r.map((v, j) => (i * 9 + j <= st.i ? v : null)));
  const count = (g: Grid) => g.flat().reduce((a, b) => a + b, 0);

  const src = useSource("coins");
  const [k, setK] = useState(5);
  const job = useOpsJob({ op: "morphology", src: src.src, k, mop: op });

  return (
    <OpView
      title="morphology: erode, dilate, open, close"
      idea={<p>Morphology slides a small structuring element over a binary image. Erosion keeps a pixel white only if the whole window is white: shapes shrink and specks vanish. Dilation makes it white if any pixel of the window is white: shapes grow and holes close. Opening is erosion then dilation, closing is dilation then erosion.</p>}
      formula={"\\text{erode}(p) = \\min_{q \\in W(p)} I(q), \\qquad \\text{dilate}(p) = \\max_{q \\in W(p)} I(q)"}
      lessons={[{ slug: "opencv-image-processing", anchor: "thresholds-and-morphology", section: "Thresholds and morphology" }]}
      code={`import cv2\nk = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))\nout = cv2.${op === "erode" ? "erode(mask, k)" : op === "dilate" ? "dilate(mask, k)" : `morphologyEx(mask, cv2.MORPH_${op.toUpperCase()}, k)`}`}
      tryThis={<>Erode: the two single specks and the thin parts disappear. Dilate: the hole in the shape fills. Open removes the specks and keeps the size; close fills the hole and keeps the size (with the lesson&apos;s example). Click a cell to switch it between 0 and 1, or change the element.</>}
      live={{
        numpy: `${PY_HEAD}\n${npArray("image", S, "int")}\n${npArray("element", E, "int")}   # the cells that count\n\ndef morph(x, op):\n    pad = 1 if op == "erode" else 0      # outside counts as white for erosion, black for dilation\n    p = np.pad(x, 1, constant_values=pad)\n    out = x.copy()\n    for i in range(x.shape[0]):\n        for j in range(x.shape[1]):\n            w = p[i:i + 3, j:j + 3][element == 1]\n            if w.size:\n                out[i, j] = w.min() if op == "erode" else w.max()\n    return out\n\nout = morph(image, "${first}")${second ? `\nout = morph(out, "${second}")` : ""}\nshow(out)\nprint("white:", out.sum())`,
        real: `import cv2\nk = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))\nout = cv2.${op === "erode" ? "erode(mask, k)" : op === "dilate" ? "dilate(mask, k)" : `morphologyEx(mask, cv2.MORPH_${op.toUpperCase()}, k)`}`,
      }}
      numbers={
        <div className="space-y-3">
          <Segmented
            label="Operation"
            value={op}
            options={[["erode", "Erode"], ["dilate", "Dilate"], ["open", "Open"], ["close", "Close"]] as const}
            onChange={setOp}
            data="morph-op"
          />
          <p className="text-xs text-foreground/70">{el.edited ? "Your 3 × 3 element: only the cells set to 1 count." : "A 3 × 3 square element."} Outside the image counts as {first === "erode" ? "white for erosion" : "black for dilation"}, so the border does not change the result.</p>
          <StepControls st={st} label={`Pixel (${first})`} />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>{`Binary image (${count(S)} white)`}<EditedBadge on={inp.edited} /></>}>
              <NumGrid grid={S} label="Binary image" range={[0, 1]} size="sm" cell={(yy, xx) => (Math.abs(yy - y) <= 1 && Math.abs(xx - x) <= 1 && E[yy - y + 1][xx - x + 1] ? { ring: WIN } : undefined)} edit={inp.edit} data="morph-input" />
              <GridTools e={inp} label="image" data="morph-input" />
            </GridBox>
            <GridBox title={<>Element<EditedBadge on={el.edited} /></>} note={emptyEl ? "No cell is 1: nothing changes." : undefined}>
              <NumGrid grid={E} label="Structuring element" range={[0, 1]} size="sm" edit={el.edit} data="morph-element" />
              <div className="mt-1 flex flex-wrap gap-1 text-xs">
                {(
                  [
                    ["Square", SQUARE3],
                    ["Plus", [[0, 1, 0], [1, 1, 1], [0, 1, 0]]],
                    ["Row", [[0, 0, 0], [1, 1, 1], [0, 0, 0]]],
                  ] as [string, Grid][]
                ).map(([l, g]) => (
                  <Tip key={l} text={`Use a ${l.toLowerCase()} element.`}>
                    <button type="button" onClick={() => el.set(g)} className="rounded-md bg-soft px-1.5 py-0.5 hover:bg-soft-strong" data-morph-el={l}>
                      {l}
                    </button>
                  </Tip>
                ))}
              </div>
              <GridTools e={el} label="element" data="morph-element" random={false} />
            </GridBox>
            <GridBox title={`After ${first} (${count(mid)} white)`}>
              <NumGrid grid={shown} label={`After ${first}`} range={[0, 1]} size="sm" cell={(yy, xx) => (yy === y && xx === x ? { ring: OUT, bold: true } : undefined)} data="morph-mid" />
            </GridBox>
            {second && (
              <GridBox title={`Then ${second}: ${op} (${count(final)} white)`}>
                <NumGrid grid={final} label={op} range={[0, 1]} size="sm" data="morph-final" />
              </GridBox>
            )}
          </div>
          <Arithmetic>
            <span data-morph-text>
              {emptyEl ? (
                <>The element is empty, so the pixel keeps its value {S[y][x]}.</>
              ) : (
                <>
                  {first === "erode" ? "min" : "max"}({win.join(", ")}) = <b>{first === "erode" ? Math.min(...win) : Math.max(...win)}</b>
                </>
              )}
            </span>
          </Arithmetic>
          {(inp.edited || el.edited) && (
            <Verdict tone="info" title="Your numbers.">
              <span data-morph-verdict>
                {count(S)} white pixels before, {count(final)} after {op}
                {count(final) === count(S) ? ": the same count." : count(final) < count(S) ? `: ${count(S) - count(final)} fewer.` : `: ${count(final) - count(S)} more.`}
              </span>
            </Verdict>
          )}
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={src} />
          <Slider label="Element size (ellipse)" value={k} min={3} max={15} step={2} onChange={setK} format={(v) => `${v} × ${v}`} />
          <JobView state={job} aspect={src.aspect}>
            {({ bin, out }) => <Pair a={bin} b={out} la="Otsu threshold of the photo" lb={`${op[0].toUpperCase()}${op.slice(1)}, ${k} × ${k}`} />}
          </JobView>
        </div>
      }
    />
  );
}

// ---------- resizing and aliasing ----------

const SRC4: Grid = [[0, 3, 9, 6]];
const STRIPES: Grid = [[0, 9, 0, 9, 0, 9, 0, 9]];

export function ResizeOp() {
  const [mode, setMode] = useState<"nearest" | "linear">("linear");
  const up = 2;
  // enlarging a 1D row by 2 with OpenCV's pixel-centre rule: source x = (d + 0.5) / 2 - 0.5
  const rowE = useGridEdit(SRC4, { min: 0, max: 9 });
  const strE = useGridEdit(STRIPES, { min: 0, max: 9 });
  const src4 = rowE.g[0];
  const ROW = strE.g[0];
  const outLen = src4.length * up;
  const st = useStepper(outLen, 3);
  const d = st.i;
  const f = (d + 0.5) / up - 0.5;
  const s0 = Math.max(0, Math.min(src4.length - 1, Math.floor(f)));
  const frac = f < 0 ? 0 : Math.min(1, f - Math.floor(f));
  const s1 = Math.min(src4.length - 1, s0 + 1);
  const valueAt = (dd: number) => {
    const ff = (dd + 0.5) / up - 0.5;
    if (mode === "nearest") return src4[Math.min(src4.length - 1, Math.floor((dd * src4.length) / outLen))];
    const a = Math.max(0, Math.min(src4.length - 1, Math.floor(ff)));
    const t = ff < 0 ? 0 : Math.min(1, ff - Math.floor(ff));
    const b = Math.min(src4.length - 1, a + 1);
    return a === src4.length - 1 ? src4[a] : src4[a] * (1 - t) + src4[b] * t;
  };
  const outRow = Array.from({ length: outLen }, (_, i) => (i <= d ? valueAt(i) : null));
  const nearSrc = Math.min(src4.length - 1, Math.floor((d * src4.length) / outLen));
  // shrinking the stripes by 2: nearest keeps every other pixel
  const half = ROW.filter((_, i) => i % 2 === 0);
  const pairs = half.map((_, i) => (ROW[2 * i] + ROW[2 * i + 1]) / 2);
  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;

  const pic = useSource("stripes");
  const [scale, setScale] = useState(0.3);
  const job = useOpsJob({ op: "resize", src: pic.src, scale, mode });

  return (
    <OpView
      title="resizing: nearest, bilinear and aliasing"
      idea={
        <>
          <p>A resized image has pixels that fall between the old ones. Nearest picks the closest old pixel: fast, blocky. Bilinear blends the 2 nearest pixels in each direction, weighted by distance: smoother.</p>
          <p>Shrinking without a blur skips pixels. Fine stripes then turn into false, coarse patterns: aliasing. Averaging the area (cv2.INTER_AREA) or blurring first prevents it.</p>
        </>
      }
      formula={"v = (1 - t)\\, v_0 + t\\, v_1, \\qquad x_{\\text{src}} = \\frac{x_{\\text{dst}} + 0.5}{f} - 0.5"}
      lessons={[{ slug: "opencv-image-processing", anchor: "geometry-resize-rotate-warp", section: "Geometry: resize, rotate, warp" }]}
      code={"import cv2\nbig = cv2.resize(img, None, fx=2, fy=2, interpolation=cv2.INTER_LINEAR)\nsmall = cv2.resize(img, None, fx=0.3, fy=0.3, interpolation=cv2.INTER_AREA)  # no aliasing"}
      tryThis={<>Step along the enlarged row with Bilinear: the 4th output pixel blends 3 and 9 with weights 0.75 and 0.25 and gives 4.5 (with the lesson&apos;s example). On the stripes chart, shrink to 30 % with Nearest and look at the rings: false patterns appear; the area average stays clean. Click a number of a row to change it.</>}
      live={{
        numpy: `${PY_HEAD}\nrow = np.array([${src4.join(", ")}], dtype=float)\nn = len(row) * 2\nxs = np.clip((np.arange(n) + 0.5) / 2 - 0.5, 0, len(row) - 1)   # source position of each output pixel\n${mode === "nearest" ? "big = row[np.minimum(np.arange(n) * len(row) // n, len(row) - 1)]   # nearest" : "big = np.interp(xs, np.arange(len(row)), row)                   # bilinear (1D: linear)"}\nshow(big)\n\nstripes = np.array([${ROW.join(", ")}], dtype=float)\nprint("every other pixel:"); show(stripes[::2])\nprint("average of pairs: "); show(stripes.reshape(-1, 2).mean(axis=1))`,
        real: `import cv2\nbig = cv2.resize(img, None, fx=2, fy=2, interpolation=cv2.INTER_${mode === "nearest" ? "NEAREST" : "LINEAR"})\nsmall = cv2.resize(img, None, fx=${scale}, fy=${scale}, interpolation=cv2.INTER_${mode === "nearest" ? "NEAREST" : "LINEAR"})\nclean = cv2.resize(img, None, fx=${scale}, fy=${scale}, interpolation=cv2.INTER_AREA)   # no aliasing`,
      }}
      numbers={
        <div className="space-y-3">
          <Segmented label="Interpolation" value={mode} options={[["nearest", "Nearest"], ["linear", "Bilinear"]] as const} onChange={setMode} data="rs-mode" />
          <StepControls st={st} label="Output pixel" />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>Row of 4 pixels<EditedBadge on={rowE.edited} /></>}>
              <NumGrid
                grid={[src4]}
                label="Source row"
                range={[0, 9]}
                cell={(_, x) => (mode === "nearest" ? (x === nearSrc ? { ring: WIN } : undefined) : x === s0 || (x === s1 && frac > 0) ? { ring: WIN } : undefined)}
                edit={rowE.edit}
                data="rs-src"
              />
              <GridTools e={rowE} label="row" data="rs-src" />
            </GridBox>
            <GridBox title="Enlarged to 8">
              <NumGrid grid={[outRow]} label="Enlarged row" range={[0, 9]} cell={(_, x) => (x === d ? { ring: OUT, bold: true } : undefined)} data="rs-out" />
            </GridBox>
          </div>
          <Arithmetic>
            <span data-rs-text>
              {mode === "nearest"
                ? `Output ${d + 1}: nearest source pixel ${nearSrc + 1}, value ${src4[nearSrc]}`
                : `Output ${d + 1}: x_src = (${d} + 0.5) / 2 − 0.5 = ${fmt(f)}${f < 0 ? ", clamped to 0" : ""}; ${s0 === src4.length - 1 || frac === 0 ? `value ${src4[s0]}` : `(1 − ${fmt(frac)}) · ${src4[s0]} + ${fmt(frac)} · ${src4[s1]} = ${fmt(valueAt(d))}`}`}
            </span>
          </Arithmetic>
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>{strE.edited ? "Your row of 8" : "Stripes, 1 pixel wide"}<EditedBadge on={strE.edited} /></>}>
              <NumGrid grid={[ROW]} label="Stripes" range={[0, 9]} size="sm" edit={strE.edit} data="rs-stripes" />
              <GridTools e={strE} label="row" data="rs-stripes" />
            </GridBox>
            <GridBox title="Halved by keeping every other pixel">
              <NumGrid grid={[half]} label="Halved" range={[0, 9]} size="sm" data="rs-alias" />
            </GridBox>
            <GridBox title="Halved by averaging pairs">
              <NumGrid grid={[pairs]} label="Averaged" range={[0, 9]} size="sm" data="rs-pairs" />
            </GridBox>
          </div>
          {!strE.edited ? (
            <Verdict tone="warn" title="Aliasing.">
              Keeping every other pixel of 0, 9, 0, 9, ... gives 0, 0, 0, 0: the stripes vanish into flat black. Averaging pairs would give 4.5 everywhere, the right mean grey.
            </Verdict>
          ) : (
            <Verdict tone={Math.abs(mean(half) - mean(ROW)) > 0.5 ? "warn" : "info"} title={Math.abs(mean(half) - mean(ROW)) > 0.5 ? "Aliasing." : "Little aliasing here."}>
              <span data-rs-verdict>
                The row has a mean of {fmt(mean(ROW))}. Keeping every other pixel gives {half.map((v) => fmt(v)).join(", ")}, with a mean of {fmt(mean(half))}; averaging pairs gives {pairs.map((v) => fmt(v)).join(", ")}, with a mean of {fmt(mean(pairs))}, always the same as the row.
              </span>
            </Verdict>
          )}
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={pic} />
          <Slider label="Shrink to" value={scale} min={0.15} max={0.8} step={0.05} onChange={setScale} format={(v) => `${Math.round(v * 100)} %`} />
          <JobView state={job} aspect={pic.aspect}>
            {(d) => (
              <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                <figure className="min-w-0" data-out-canvas>
                  <ImgCanvas img={d.back} label={`${mode} shrink, shown enlarged`} pixelated className="rounded-md border border-border" />
                  <figcaption className="mt-1 text-xs text-foreground/70">
                    {mode === "nearest" ? "Nearest" : "Bilinear"} to {d.sw} × {d.sh}, shown enlarged
                  </figcaption>
                </figure>
                <figure className="min-w-0">
                  <ImgCanvas img={d.areaBig} label="Area average, shown enlarged" pixelated className="rounded-md border border-border" />
                  <figcaption className="mt-1 text-xs text-foreground/70">
                    Area average (cv2.INTER_AREA) to {d.aw} × {d.ah}: no false patterns
                  </figcaption>
                </figure>
              </div>
            )}
          </JobView>
          <p className="text-xs text-foreground/70">For rotations, warps and the full set of interpolations, use the Image lab.</p>
        </div>
      }
    />
  );
}
