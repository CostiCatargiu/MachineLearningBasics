"use client";

import { useState } from "react";
import { ImgCanvas } from "../../demos/opencv/ImgCanvas";
import type { Img } from "../../demos/opencv/imgproc";
import { Slider } from "./ui";
import { Arithmetic, EditedBadge, GridBox, GridTools, NumGrid, OUT, OpView, Segmented, StepControls, Verdict, WIN, useGridEdit, useStepper } from "./ui";
import { PY_HEAD, npArray } from "./code";
import { argMax, fmt } from "./grid";
import type { Grid } from "./grid";
import { SourcePicker, useSource } from "./source";
import { ACROSS, GAUSS3, hysteresis, quantize } from "./imgops";
import { JobView, useOpsJob } from "./useOpsJob";
import type { F } from "./imgops";

// ---------- Canny ----------

/** Lesson 13's Canny grid: a dark region (1), a bright region (8) and one noisy pixel (15). */
const CANNY_IMG: Grid = [
  [1, 1, 1, 1, 8, 8, 8],
  [1, 1, 1, 1, 8, 8, 8],
  [1, 1, 1, 8, 8, 8, 8],
  [1, 15, 1, 8, 8, 8, 8],
  [1, 1, 1, 8, 8, 8, 8],
  [1, 1, 1, 8, 8, 8, 8],
];
const HIGH = 21;
const LOW = 10;

/** Same-size 3 x 3 correlation that repeats the border pixels, as the lesson's animation does. */
function convRep(g: Grid, k: number[]): Grid {
  const H = g.length;
  const W = g[0].length;
  const at = (y: number, x: number) => g[Math.min(H - 1, Math.max(0, y))][Math.min(W - 1, Math.max(0, x))];
  return g.map((row, y) =>
    row.map((_, x) => {
      let s = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s += k[(a + 1) * 3 + b + 1] * at(y + a, x + b);
      return s;
    }),
  );
}

function cannyGrid(img: Grid) {
  const blur = convRep(img, GAUSS3);
  const gx = convRep(blur, [-1, 0, 1, -2, 0, 2, -1, 0, 1]);
  const gy = convRep(blur, [-1, -2, -1, 0, 0, 0, 1, 2, 1]);
  const H = blur.length;
  const W = blur[0].length;
  const mag = gx.map((r, y) => r.map((v, x) => Math.hypot(v, gy[y][x])));
  const dir = gx.map((r, y) => r.map((v, x) => quantize(((((Math.atan2(gy[y][x], v) * 180) / Math.PI) % 180) + 180) % 180)));
  const inside = (y: number, x: number) => y >= 0 && y < H && x >= 0 && x < W;
  const thin = mag.map((r, y) =>
    r.map((v, x) => {
      const [dy, dx] = ACROSS[dir[y][x]];
      const p = inside(y + dy, x + dx) ? mag[y + dy][x + dx] : 0;
      const q = inside(y - dy, x - dx) ? mag[y - dy][x - dx] : 0;
      return v >= p && v > q ? v : 0;
    }),
  );
  const f: F = { w: W, h: H, data: Float32Array.from(thin.flat()) };
  const { cls, edge } = hysteresis(f, LOW, HIGH);
  const clsG = thin.map((r, y) => r.map((_, x) => cls[y * W + x]));
  const edgeG = thin.map((r, y) => r.map((_, x) => edge[y * W + x]));
  return { blur, mag, dir, thin, clsG, edgeG };
}

const CANNY = cannyGrid(CANNY_IMG);

const STEPS = ["The image", "1. Blur", "2. Gradient strength", "3. Thin the edges", "4. Two thresholds and hysteresis"];

export function CannyOp({ choice }: { choice?: string }) {
  const inp = useGridEdit(CANNY_IMG, { min: 0, max: 99, randMax: 15 });
  const img = inp.g;
  const C = inp.edited ? cannyGrid(img) : CANNY;
  const st = useStepper(STEPS.length, choice === "end" ? 4 : 0);
  const kept = C.edgeG.flat().filter(Boolean).length;
  const dropped = C.clsG.flat().filter((v, i) => v === 1 && !C.edgeG.flat()[i]).length;
  const [cell, setCell] = useState<[number, number]>([5, 3]);
  const [cy, cx] = cell;
  const d = C.dir[cy][cx];
  const [dy, dx] = ACROSS[d];
  const nb = (y: number, x: number) => (y >= 0 && y < 6 && x >= 0 && x < 7 ? C.mag[y][x] : 0);

  const grid: Grid = st.i === 0 ? img : st.i === 1 ? C.blur : st.i === 2 ? C.mag : st.i === 3 ? C.thin : C.edgeG.map((r, y) => r.map((v, x) => (v ? C.thin[y][x] : C.clsG[y][x] === 1 ? -C.thin[y][x] : 0)));
  const ring = (y: number, x: number) => {
    if (y === cy && x === cx) return { ring: OUT, bold: true };
    if (st.i === 3 && ((y === cy + dy && x === cx + dx) || (y === cy - dy && x === cx - dx))) return { ring: WIN };
    return undefined;
  };

  // the real image: every stage at once, the slider picks the stage to show
  const src = useSource("coins");
  const [low, setLow] = useState(40);
  const [high, setHigh] = useState(100);
  const [view, setView] = useState<"blur" | "mag" | "thin" | "final">("final");
  const job = useOpsJob({ op: "canny", src: src.src, view, low: view === "final" ? low : 0, high: view === "final" ? high : 0 });

  const peak = argMax(img);
  const text =
    st.i === 0
      ? inp.edited
        ? `Your input: from ${fmt(Math.min(...img.flat()))} to ${fmt(peak.v)}. Click a number to change it.`
        : "The input: 1 on the dark side, 8 on the bright side, and one noisy 15. Click a number to change it."
      : st.i === 1
        ? inp.edited
          ? `Gaussian 3 × 3 (1 2 1 / 2 4 2 / 1 2 1, divided by 16): the largest input, ${fmt(peak.v)} at row ${peak.y + 1}, column ${peak.x + 1}, becomes ${fmt(C.blur[peak.y][peak.x])}.`
          : `Gaussian 3 × 3 (1 2 1 / 2 4 2 / 1 2 1, divided by 16): the noisy 15 becomes ${fmt(C.blur[3][1])}.`
        : st.i === 2
          ? `G = √(Gx² + Gy²) of the blurred image. The bottom row has ${C.mag[5].slice(1, 5).map((v) => fmt(v)).join(", ")}${inp.edited ? " in columns 2 to 5." : ": a band about 3 pixels wide."}`
          : st.i === 3
            ? `Cell (${cy + 1}, ${cx + 1}): direction ${d}°, so it is compared with ${fmt(nb(cy + dy, cx + dx))} and ${fmt(nb(cy - dy, cx - dx))}. ${fmt(C.mag[cy][cx])} ${C.thin[cy][cx] > 0 ? "is the largest and stays." : "is not the largest and becomes 0."}`
            : `Above ${HIGH}: an edge for sure. Between ${LOW} and ${HIGH}: weak, kept only if it touches an edge pixel (positive values are kept, negative ones dropped). Here ${kept} pixel${kept === 1 ? " is" : "s are"} kept and ${dropped} weak pixel${dropped === 1 ? " is" : "s are"} dropped.`;

  return (
    <OpView
      title="Canny edge detection"
      idea={<p>Canny turns the thick, noisy edges of Sobel into lines 1 pixel wide in four steps: blur away the noise, compute the gradient, keep only the pixels that are the largest across the edge (non-maximum suppression), then keep the strong pixels and the weak ones that connect to them (hysteresis).</p>}
      formula={"\\text{keep } G(p) \\text{ if } G(p) \\ge G(p + \\vec d) \\text{ and } G(p) > G(p - \\vec d), \\; \\vec d \\in \\{0^\\circ, 45^\\circ, 90^\\circ, 135^\\circ\\}"}
      lessons={[{ slug: "filters-and-features", anchor: "canny-edge-detection", section: "Canny edge detection" }]}
      code={"import cv2\nblur = cv2.GaussianBlur(gray, (5, 5), 0)\nedges = cv2.Canny(blur, 50, 150)     # low and high thresholds"}
      tryThis={<>At step 3, click 19.57 in the bottom row: it loses to 20.14 and becomes 0 (with the lesson&apos;s example). At step 4 the two weak pixels left by the noise connect to nothing and are dropped. On the image, lower the high threshold and watch more edges grow. At step 0, click a number to change the image.</>}
      live={{
        numpy: `${PY_HEAD}\n${npArray("image", img)}\n\ndef conv(x, K):                       # 3 x 3, same size, repeat the border pixels\n    p = np.pad(x, 1, mode="edge")\n    return np.array([[(p[i:i + 3, j:j + 3] * K).sum() for j in range(x.shape[1])] for i in range(x.shape[0])])\n\nblur = conv(image, np.array([[1, 2, 1], [2, 4, 2], [1, 2, 1]]) / 16)\nKx = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=float)\ngx, gy = conv(blur, Kx), conv(blur, Kx.T)\nprint("1. blur"); show(blur)\nprint("2. gradient strength"); show(np.hypot(gx, gy))`,
        real: "import cv2\nblur = cv2.GaussianBlur(gray, (5, 5), 0)\nedges = cv2.Canny(blur, low, high)     # low and high thresholds",
      }}
      numbers={
        <div className="space-y-3">
          <StepControls st={st} label="Step" describe={(i) => STEPS[i]} />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>{STEPS[st.i]}<EditedBadge on={inp.edited} /></>} note={st.i === 3 ? "Click a cell to see its comparison." : st.i === 4 ? "Positive: kept edge. Negative (pink): weak and dropped." : undefined}>
              <NumGrid grid={grid} label={STEPS[st.i]} shade={st.i === 4 ? "signed" : "gray"} digits={2} cell={ring} onCell={st.i === 3 ? (y, x) => setCell([y, x]) : undefined} edit={st.i === 0 ? inp.edit : undefined} data="canny-grid" />
              {st.i === 0 && <GridTools e={inp} label="image" data="canny-grid" />}
            </GridBox>
            {st.i >= 2 && (
              <GridBox title="Direction (rounded)">
                <NumGrid grid={C.dir} label="Rounded direction in degrees" shade="none" size="sm" digits={0} cell={(y, x) => (y === cy && x === cx ? { ring: OUT } : undefined)} />
              </GridBox>
            )}
          </div>
          <Arithmetic>
            <span data-canny-text>{text}</span>
          </Arithmetic>
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={src} />
          <Segmented label="Show" value={view} options={[["blur", "1. Blur"], ["mag", "2. Gradient"], ["thin", "3. Thinned"], ["final", "4. Hysteresis"]] as const} onChange={setView} data="canny-view" />
          {view === "final" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Slider label="Low threshold" value={low} min={5} max={200} step={1} onChange={setLow} format={(v) => String(v)} />
              <Slider label="High threshold" value={high} min={10} max={400} step={1} onChange={setHigh} format={(v) => String(v)} />
            </div>
          )}
          <JobView state={job} aspect={src.aspect}>
            {(d) => <Pair input={d.input} output={d.out} label={view === "final" ? "Edges (white); weak pixels that were dropped in pink" : view === "blur" ? "Gaussian 5 × 5" : view === "mag" ? "Gradient strength" : "After non-maximum suppression"} />}
          </JobView>
        </div>
      }
    />
  );
}

function Pair({ input, output, label }: { input: Img; output: Img; label: string }) {
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      <figure className="min-w-0">
        <ImgCanvas img={input} label="Input" className="rounded-md border border-border" />
        <figcaption className="mt-1 text-xs text-foreground/70">
          Input ({input.w} × {input.h})
        </figcaption>
      </figure>
      <figure className="min-w-0" data-out-canvas>
        <ImgCanvas img={output} label={label} className="rounded-md border border-border" />
        <figcaption className="mt-1 text-xs text-foreground/70">{label}</figcaption>
      </figure>
    </div>
  );
}

// ---------- Harris ----------

const PATCHES: Record<string, { label: string; g: Grid }> = {
  flat: { label: "Flat", g: Array.from({ length: 5 }, () => Array(5).fill(1)) },
  edge: { label: "Edge", g: Array.from({ length: 5 }, () => [0, 0, 1, 1, 1]) },
  corner: { label: "Corner", g: Array.from({ length: 5 }, (_, y) => Array.from({ length: 5 }, (_, x) => (y >= 2 && x >= 2 ? 1 : 0))) },
};

const SXk = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
const SYk = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

export function HarrisOp({ choice }: { choice?: string }) {
  const [pid, setPid] = useState<string>(choice && PATCHES[choice] ? choice : "corner");
  const inp = useGridEdit(PATCHES[pid].g, { min: 0, max: 9, randMax: 1 });
  const g = inp.g;
  const st = useStepper(9, 8);
  const per = (() =>
      Array.from({ length: 9 }, (_, i) => {
        const y = Math.floor(i / 3) + 1;
        const x = (i % 3) + 1;
        let gx = 0;
        let gy = 0;
        for (let a = -1; a <= 1; a++)
          for (let b = -1; b <= 1; b++) {
            gx += SXk[(a + 1) * 3 + b + 1] * g[y + a][x + b];
            gy += SYk[(a + 1) * 3 + b + 1] * g[y + a][x + b];
          }
        return { gx, gy };
      }))();
  const upto = per.slice(0, st.i + 1);
  const a = upto.reduce((s, p) => s + p.gx * p.gx, 0);
  const b = upto.reduce((s, p) => s + p.gx * p.gy, 0);
  const c = upto.reduce((s, p) => s + p.gy * p.gy, 0);
  const k = 0.05;
  const det = a * c - b * b;
  const tr = a + c;
  const R = det - k * tr * tr;
  const wy = Math.floor(st.i / 3);
  const wx = st.i % 3;
  const gxGrid = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i * 3 + j <= st.i ? per[i * 3 + j].gx : null)));
  const gyGrid = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i * 3 + j <= st.i ? per[i * 3 + j].gy : null)));

  const src = useSource("document");
  const [share, setShare] = useState(0.02);
  const job = useOpsJob({ op: "harris", src: src.src, share });

  return (
    <OpView
      title="Harris corners"
      idea={<p>A corner is where the brightness changes in two directions. Harris adds up the products of the gradients over a small window into a 2 × 2 matrix M. On a flat patch M is 0, on an edge only one direction is large, at a corner both are. The response R is large and positive only at corners.</p>}
      formula={"M = \\sum_{W} \\begin{pmatrix} G_x^2 & G_x G_y \\\\ G_x G_y & G_y^2 \\end{pmatrix} = \\begin{pmatrix} a & b \\\\ b & c \\end{pmatrix}, \\quad R = (ac - b^2) - k\\,(a + c)^2"}
      lessons={[{ slug: "filters-and-features", anchor: "corners-the-harris-detector", section: "Corners: the Harris detector" }]}
      code={"import cv2, numpy as np\nR = cv2.cornerHarris(np.float32(gray), blockSize=5, ksize=3, k=0.05)\ncorners = np.argwhere(R > 0.02 * R.max())"}
      tryThis={<>With all 9 pixels added, the corner gives a = 52, b = 16, c = 52 and R = 1907.2; the edge gives R = −460.8; the flat patch 0 (with the lesson&apos;s patches). On the document photo, the page corners and the letters respond, the long page edges do not. Click a number of the patch to change it.</>}
      live={{
        numpy: `${PY_HEAD}\n${npArray("patch", g)}\nKx = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=float)   # Sobel x; Sobel y is Kx.T\na = b = c = 0.0\nfor y in range(1, 4):                       # the 9 inner pixels, weight 1\n    for x in range(1, 4):\n        w = patch[y - 1:y + 2, x - 1:x + 2]\n        gx, gy = (w * Kx).sum(), (w * Kx.T).sum()\n        a, b, c = a + gx * gx, b + gx * gy, c + gy * gy\nk = 0.05\nR = (a * c - b * b) - k * (a + c) ** 2\nprint("a", a, "b", b, "c", c, "R", round(R, 1))`,
        real: "import cv2, numpy as np\nR = cv2.cornerHarris(np.float32(gray), blockSize=5, ksize=3, k=0.05)\ncorners = np.argwhere(R > 0.02 * R.max())",
      }}
      numbers={
        <div className="space-y-3">
          <Segmented
            label="Patch"
            value={pid}
            options={Object.entries(PATCHES).map(([id, p]) => [id, p.label] as const)}
            onChange={(v) => {
              setPid(v);
              inp.reset();
            }}
            data="harris-patch"
          />
          <p className="text-xs text-foreground/70">As in the lesson: Sobel at the 9 inner pixels, every pixel weight 1, and k = 0.05. Step to add the pixels one by one.</p>
          <StepControls st={st} label="Pixel" />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>Patch 5 × 5<EditedBadge on={inp.edited} /></>}>
              <NumGrid grid={g} label="Patch" range={[0, Math.max(1, ...g.flat())]} cell={(y, x) => (y >= wy && y < wy + 3 && x >= wx && x < wx + 3 ? { ring: WIN } : undefined)} edit={inp.edit} data="harris-input" />
              <GridTools e={inp} label="patch" data="harris-input" />
            </GridBox>
            <GridBox title="Gx">
              <NumGrid grid={gxGrid} label="Gx" shade="signed" cell={(y, x) => (y === wy && x === wx ? { ring: OUT } : undefined)} />
            </GridBox>
            <GridBox title="Gy">
              <NumGrid grid={gyGrid} label="Gy" shade="signed" cell={(y, x) => (y === wy && x === wx ? { ring: OUT } : undefined)} />
            </GridBox>
          </div>
          <Arithmetic>
            <div>
              a = ΣGx² = {fmt(a)}, b = ΣGx·Gy = {fmt(b)}, c = ΣGy² = {fmt(c)}
            </div>
            <div data-harris-r={fmt(R, 1)}>
              R = ({fmt(a)}·{fmt(c)} − {fmt(b)}²) − 0.05·({fmt(tr)})² = {fmt(det)} − {fmt(k * tr * tr, 1)} = <b>{fmt(R, 1)}</b>
            </div>
          </Arithmetic>
          {st.i === 8 && (
            <Verdict tone={R > 0 ? "good" : R < 0 ? "warn" : "info"} title={R > 0 ? "A corner." : R < 0 ? "An edge." : a === 0 && c === 0 ? "Flat." : "Neither."}>
              {R > 0
                ? "Both a and c are large, so the brightness changes in two directions."
                : R < 0
                  ? "One direction dominates (a and c are far apart, or b is large), so R is negative."
                  : a === 0 && c === 0
                    ? "No gradient, so M is 0 and R is 0."
                    : "R is exactly 0: between an edge and a corner."}
            </Verdict>
          )}
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={src} />
          <Slider label="Keep responses above this share of the strongest" value={share} min={0.002} max={0.2} step={0.002} onChange={setShare} format={(v) => `${(v * 100).toFixed(1)} %`} />
          <JobView state={job} aspect={src.aspect}>
            {(d) => <Pair input={d.input} output={d.marked} label={`${d.count} corners (local maxima of R, 5 × 5 Gaussian window)`} />}
          </JobView>
        </div>
      }
    />
  );
}
