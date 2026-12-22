"use client";

import { useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { ImgCanvas } from "../../demos/opencv/ImgCanvas";
import { Slider } from "./ui";
import { useTheme } from "@/lib/useTheme";
import { Arithmetic, Bars, EditedBadge, GridBox, GridTools, NumGrid, OUT, OpView, Segmented, StepControls, Verdict, WIN, useGridEdit, useStepper } from "./ui";
import { fmt } from "./grid";
import type { Grid } from "./grid";
import { PY_HEAD, npArray } from "./code";
import { SourcePicker, useSource } from "./source";
import { LBP_ORDER, rectSum } from "./imgops";
import type { Dones } from "./compute";
import { JobView, useOpsJob } from "./useOpsJob";

// ---------- HOG ----------

/** A 10 x 10 patch (an 8 x 8 cell plus a 1-pixel border for Sobel): a bright disc on the right half, and a diagonal edge. */
const HOG_PATCH: Grid = Array.from({ length: 10 }, (_, y) =>
  Array.from({ length: 10 }, (_, x) => {
    const d = Math.hypot(x - 6.5, y - 4.5);
    return Math.round(d < 3.2 ? 200 : 40 + 6 * (x + y));
  }),
);

const BIN_LABELS = ["0", "20", "40", "60", "80", "100", "120", "140", "160"];

export function HogOp({ pos }: { pos?: number }) {
  const st = useStepper(64, pos ?? 0);
  const inp = useGridEdit(HOG_PATCH, { min: 0, max: 255 });
  const G = inp.g;
  const py = Math.floor(st.i / 8);
  const px = st.i % 8;
  const pix = (() => {
    const out: { gx: number; gy: number; m: number; a: number; bin: number }[] = [];
    for (let y = 1; y <= 8; y++)
      for (let x = 1; x <= 8; x++) {
        const g = G;
        const gx = -g[y - 1][x - 1] + g[y - 1][x + 1] - 2 * g[y][x - 1] + 2 * g[y][x + 1] - g[y + 1][x - 1] + g[y + 1][x + 1];
        const gy = -g[y - 1][x - 1] - 2 * g[y - 1][x] - g[y - 1][x + 1] + g[y + 1][x - 1] + 2 * g[y + 1][x] + g[y + 1][x + 1];
        const m = Math.hypot(gx, gy);
        const a = ((((Math.atan2(gy, gx) * 180) / Math.PI) % 180) + 180) % 180;
        out.push({ gx, gy, m, a, bin: Math.min(8, Math.floor(a / 20)) });
      }
    return out;
  })();
  const fullHist = Array(9).fill(0);
  for (const q of pix) fullHist[q.bin] += q.m;
  const topBin = fullHist.reduce((b, v, i) => (v > fullHist[b] + 1e-9 ? i : b), 0);
  const hist = Array(9).fill(0);
  for (let i = 0; i <= st.i; i++) hist[pix[i].bin] += pix[i].m;
  const p = pix[st.i];

  const src = useSource("portrait");
  const [cell, setCell] = useState<"6" | "8" | "12">("8");
  const job = useOpsJob({ op: "hog", src: src.src, cell: Number(cell) });

  return (
    <OpView
      title="HOG, histograms of oriented gradients"
      idea={
        <>
          <p>HOG describes the shape in a window by its edge directions. Cut the image into cells of 8 × 8 pixels. Each of the 64 pixels votes for one of 9 direction bins of 20° each, with a vote equal to its gradient strength. So 64 gradients become 9 numbers per cell.</p>
          <p>Directions are unsigned: 200° counts as 20°, because a dark-to-light and a light-to-dark edge with the same orientation are the same outline.</p>
        </>
      }
      formula={"\\theta = \\operatorname{atan2}(G_y, G_x) \\bmod 180^\\circ, \\quad b = \\lfloor \\theta / 20^\\circ \\rfloor, \\quad h_b = \\sum_{\\text{pixels in bin } b} G"}
      lessons={[{ slug: "filters-and-features", anchor: "hog-histograms-of-oriented-gradients", section: "HOG: histograms of oriented gradients" }]}
      code={"from skimage.feature import hog\nfeat, picture = hog(gray, orientations=9, pixels_per_cell=(8, 8),\n                    cells_per_block=(2, 2), visualize=True)\n# a 64 x 128 window gives 105 blocks x 36 = 3,780 numbers"}
      tryThis={<>Press Play and watch each pixel add its strength to one bar. The pixels on the rim of the disc vote for many directions; the background slope always votes for the same bin (45°, bin 2, with the lesson&apos;s example). On the image, a bigger cell gives fewer, coarser histograms. Click a pixel value to change it.</>}
      live={{
        numpy: `${PY_HEAD}\n# the 8 x 8 cell with a 1-pixel border for Sobel (10 x 10)\n${npArray("patch", G)}\nKx = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=float)\nhist = np.zeros(9)\nfor y in range(1, 9):\n    for x in range(1, 9):\n        w = patch[y - 1:y + 2, x - 1:x + 2]\n        gx, gy = (w * Kx).sum(), (w * Kx.T).sum()\n        theta = np.degrees(np.arctan2(gy, gx)) % 180   # unsigned direction\n        hist[min(8, int(theta // 20))] += np.hypot(gx, gy)\nshow(hist, 0)`,
        real: "from skimage.feature import hog\nfeat, picture = hog(gray, orientations=9, pixels_per_cell=(8, 8),\n                    cells_per_block=(2, 2), visualize=True)",
        realTitle: "scikit-image, on the real image",
      }}
      numbers={
        <div className="space-y-3">
          <StepControls st={st} label="Pixel" />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>One 8 × 8 cell (pixel values)<EditedBadge on={inp.edited} /></>} note="The border pixels around the cell, used by Sobel, stay as they are.">
              <NumGrid
                grid={G.slice(1, 9).map((r) => r.slice(1, 9))}
                label="Cell"
                range={[0, 255]}
                size="sm"
                digits={0}
                cell={(y, x) => (y === py && x === px ? { ring: WIN, bold: true } : y * 8 + x > st.i ? undefined : { dim: true })}
                edit={{ ...inp.edit, onSet: (y, x, v) => inp.edit.onSet(y + 1, x + 1, v) }}
                data="hog-cell"
              />
              <GridTools e={inp} label="cell" data="hog-cell" />
            </GridBox>
            <GridBox title="Histogram of the cell: 9 bins of 20°">
              <div className="w-72 max-w-full">
                <Bars values={hist} labels={BIN_LABELS} highlight={p.bin} label="Orientation histogram" data="hog-hist" />
              </div>
              <p className="mt-1 font-mono text-[11px] text-foreground/70" data-hog-bins={hist.length}>
                {hist.map((v) => fmt(v, 0)).join(" · ")}
              </p>
            </GridBox>
          </div>
          <Arithmetic>
            <div>
              Pixel ({py + 1}, {px + 1}): Gx = {fmt(p.gx)}, Gy = {fmt(p.gy)}
            </div>
            <div>
              G = √({fmt(p.gx)}² + {fmt(p.gy)}²) = {fmt(p.m, 1)}, θ = {fmt(p.a, 1)}°, bin ⌊{fmt(p.a, 1)} / 20⌋ = {p.bin} ({p.bin * 20}° to {p.bin * 20 + 20}°)
            </div>
            <div>Bin {p.bin} is now {fmt(hist[p.bin], 1)}.</div>
          </Arithmetic>
          {st.i === 63 && (
            <Verdict tone="good" title="64 gradients, 9 numbers.">
              Every pixel of the cell voted once. HOG then normalizes blocks of 2 × 2 cells (36 numbers each) so the result does not depend on the lighting.
              {inp.edited && (
                <span data-hog-verdict>
                  {" "}
                  {fullHist[topBin] === 0
                    ? "Here every gradient is 0, so all 9 bars are 0."
                    : `The tallest bar is bin ${topBin} (${topBin * 20}° to ${topBin * 20 + 20}°) with ${fmt(fullHist[topBin], 0)} of the total ${fmt(fullHist.reduce((a, b) => a + b, 0), 0)}.`}
                </span>
              )}
            </Verdict>
          )}
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={src} />
          <Segmented label="Cell size" value={cell} options={[["6", "6 px"], ["8", "8 px"], ["12", "12 px"]] as const} onChange={setCell} data="hog-cellsize" />
          <JobView state={job} aspect={src.aspect}>
            {({ input: gray, ncx, ncy, lines }) => (
              <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                <figure className="min-w-0">
                  <ImgCanvas img={gray} label="Input" className="rounded-md border border-border" />
                  <figcaption className="mt-1 text-xs text-foreground/70">
                    Input ({gray.w} × {gray.h})
                  </figcaption>
                </figure>
                <figure className="min-w-0" data-out-canvas>
                  <HogPicture w={gray.w} h={gray.h} lines={lines} />
                  <figcaption className="mt-1 text-xs text-foreground/70">
                    HOG picture: {ncx} × {ncy} cells × 9 bins = {(ncx * ncy * 9).toLocaleString("en-US")} numbers. Each line is one bin, drawn along the edge, as bright as its vote.
                  </figcaption>
                </figure>
              </div>
            )}
          </JobView>
        </div>
      }
    />
  );
}

/** The Haar map of the photo with the window under the pointer, read from the integral image in 8 lookups. */
function HaarView({ d }: { d: Dones["integral"] }) {
  const { input: gray, haar, hw, hh, total } = d;
  const w = d.win;
  const ii = { S: d.S, w: gray.w };
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover({ x: Math.floor(((e.clientX - r.left) / r.width) * hw), y: Math.floor(((e.clientY - r.top) / r.height) * hh) });
  };
  const hv = hover && hover.x >= 0 && hover.y >= 0 && hover.x < hw && hover.y < hh ? hover : null;
  const top = hv ? rectSum(ii, hv.x, hv.y, hv.x + w, hv.y + w / 2) : 0;
  const bottom = hv ? rectSum(ii, hv.x, hv.y + w / 2, hv.x + w, hv.y + w) : 0;
  const theme = useTheme();
  return (
    <div className="space-y-2">
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <figure className="min-w-0">
          <div className="relative">
            <ImgCanvas img={gray} label="Input" className="rounded-md border border-border" />
            {hv && (
              <div className="pointer-events-none absolute" style={{ left: `${(hv.x / gray.w) * 100}%`, top: `${(hv.y / gray.h) * 100}%`, width: `${(w / gray.w) * 100}%`, height: `${(w / gray.h) * 100}%` }}>
                <div className="h-1/2 border-2 border-b-0" style={{ borderColor: theme === "light" ? "#0e7490" : "#22d3ee" }} />
                <div className="h-1/2 border-2" style={{ borderColor: "#f59e0b" }} />
              </div>
            )}
          </div>
          <figcaption className="mt-1 text-xs text-foreground/70">
            Input ({gray.w} × {gray.h}). Total of all pixels from one lookup: {total.toLocaleString("en-US")}
          </figcaption>
        </figure>
        <figure className="min-w-0" data-out-canvas>
          <div className="relative cursor-crosshair touch-none" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
            <ImgCanvas img={haar} label="Haar feature at every position" className="rounded-md border border-border" />
          </div>
          <figcaption className="mt-1 text-xs text-foreground/70">
            Bottom half minus top half of a {w} × {w} window at every position ({hw} × {hh}). Yellow: the top is darker than the bottom, like eyes over cheeks.
          </figcaption>
        </figure>
      </div>
      <p className="font-mono text-xs" aria-live="polite">
        {hv ? `At (${hv.x}, ${hv.y}): top ${top.toLocaleString("en-US")}, bottom ${bottom.toLocaleString("en-US")}, feature ${(bottom - top).toLocaleString("en-US")}, from 8 lookups` : "Move over the feature map to read one window; it is drawn on the input (top half blue, bottom half orange)."}
      </p>
    </div>
  );
}

/** The usual HOG picture (its lines come from the image job): x1, y1, x2, y2 and opacity per line. */
function HogPicture({ w, h, lines }: { w: number; h: number; lines: Float64Array }) {
  const items = [];
  for (let i = 0; i < lines.length; i += 5)
    items.push(<line key={i / 5} x1={lines[i]} y1={lines[i + 1]} x2={lines[i + 2]} y2={lines[i + 3]} stroke="#fff" strokeOpacity={lines[i + 4]} strokeWidth={0.9} />);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full rounded-md border border-border bg-black" role="img" aria-label="HOG picture" data-hog-picture>
      {items}
    </svg>
  );
}

// ---------- LBP ----------

/** Lesson 13's LBP window in the middle of a 5 x 5 patch. */
const LBP_PATCH: Grid = [
  [3, 4, 6, 5, 2],
  [5, 7, 2, 5, 1],
  [6, 9, 6, 3, 4],
  [2, 8, 6, 7, 8],
  [1, 3, 5, 6, 9],
];

const POS_NAMES = ["top-left", "top", "top-right", "right", "bottom-right", "bottom", "bottom-left", "left"];

export function LbpOp({ pos }: { pos?: number }) {
  const st = useStepper(9, pos ?? 4);
  const inp = useGridEdit(LBP_PATCH, { min: 0, max: 255, randMax: 9 });
  const P = inp.g;
  const cy = Math.floor(st.i / 3) + 1;
  const cx = (st.i % 3) + 1;
  const c = P[cy][cx];
  const bits = LBP_ORDER.map(([dy, dx]) => (P[cy + dy][cx + dx] >= c ? 1 : 0));
  const code = bits.reduce<number>((s, b, p) => s + (b << (7 - p)), 0);
  const codes = [1, 2, 3].map((y) => [1, 2, 3].map((x) => LBP_ORDER.reduce((s, [dy, dx], p) => s + ((P[y + dy][x + dx] >= P[y][x] ? 1 : 0) << (7 - p)), 0)));
  const shown = codes.map((r, i) => r.map((v, j) => (i * 3 + j <= st.i ? v : null)));
  const bitGrid: (number | null)[][] = [
    [bits[0], bits[1], bits[2]],
    [bits[7], null, bits[3]],
    [bits[6], bits[5], bits[4]],
  ];

  const src = useSource("stripes");
  const [bright, setBright] = useState(0);
  const job = useOpsJob({ op: "lbp", src: src.src, bright });

  return (
    <OpView
      title="LBP, local binary patterns"
      idea={<p>LBP describes texture without a single multiplication. Compare each of the 8 neighbours with the centre: at least as bright gives 1, darker gives 0. Read the 8 bits clockwise from the top-left and you get a byte, a code from 0 to 255. The histogram of the codes over a region describes its texture.</p>}
      formula={"\\mathrm{LBP} = \\sum_{p=0}^{7} s(g_p - g_c)\\, 2^{p}, \\qquad s(z) = 1 \\text{ if } z \\ge 0, \\text{ else } 0"}
      lessons={[{ slug: "filters-and-features", anchor: "lbp-texture-codes", section: "LBP: texture codes" }]}
      code={"from skimage.feature import local_binary_pattern\ncodes = local_binary_pattern(gray, P=8, R=1)\nhist, _ = np.histogram(codes, bins=256, range=(0, 256))"}
      tryThis={<>The centre window is the lesson&apos;s: centre 6, bits 10001111, code 128 + 8 + 4 + 2 + 1 = 143 (with the lesson&apos;s example). On the image, raise the brightness: the codes and the histogram do not change, except where pixels hit 255. Click a number of the image to change it.</>}
      live={{
        numpy: `${PY_HEAD}\n${npArray("image", P, "int")}\n# the 8 neighbours clockwise from the top-left, each worth 128, 64, ..., 1\norder = [(-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1)]\ncodes = np.zeros((3, 3), dtype=int)\nfor y in range(1, 4):\n    for x in range(1, 4):\n        bits = [int(image[y + dy, x + dx] >= image[y, x]) for dy, dx in order]\n        codes[y - 1, x - 1] = int("".join(map(str, bits)), 2)\nshow(codes)`,
        real: "from skimage.feature import local_binary_pattern\nimport numpy as np\ncodes = local_binary_pattern(gray, P=8, R=1)\nhist, _ = np.histogram(codes, bins=256, range=(0, 256))",
        realTitle: "scikit-image, on the real image",
      }}
      numbers={
        <div className="space-y-3">
          <StepControls st={st} label="Centre pixel" />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>Image 5 × 5<EditedBadge on={inp.edited} /></>}>
              <NumGrid grid={P} label="Image" range={[0, Math.max(9, ...P.flat())]} cell={(y, x) => (y === cy && x === cx ? { ring: OUT, bold: true } : Math.abs(y - cy) <= 1 && Math.abs(x - cx) <= 1 ? { ring: WIN } : undefined)} edit={inp.edit} data="lbp-input" />
              <GridTools e={inp} label="image" data="lbp-input" />
            </GridBox>
            <GridBox title={`Bits (centre ${c})`}>
              <NumGrid grid={bitGrid} label="Bits" range={[0, 1]} data="lbp-bits" />
            </GridBox>
            <GridBox title="LBP codes 3 × 3">
              <NumGrid grid={shown} label="Codes" shade="none" digits={0} cell={(y, x) => (y === cy - 1 && x === cx - 1 ? { ring: OUT, bold: true } : undefined)} data="lbp-codes" />
            </GridBox>
          </div>
          <Arithmetic>
            <div>
              {LBP_ORDER.map(([dy, dx], p) => `${POS_NAMES[p]} ${P[cy + dy][cx + dx]} ${P[cy + dy][cx + dx] >= c ? "≥" : "<"} ${c} → ${bits[p]}`).join(", ")}
            </div>
            <div data-lbp-code={code}>
              Bits {bits.join("")} = {bits.map((b, p) => (b ? 128 >> p : 0)).filter(Boolean).join(" + ") || "0"} = <b>{code}</b>
            </div>
          </Arithmetic>
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={src} />
          <Slider label="Add to every pixel" value={bright} min={0} max={80} step={5} onChange={setBright} format={(v) => `+${v}`} />
          <JobView state={job} aspect={src.aspect}>
            {({ input: shifted, out, hist }) => (
              <div className="space-y-2">
                <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                  <figure className="min-w-0">
                    <ImgCanvas img={shifted} label="Input" className="rounded-md border border-border" />
                    <figcaption className="mt-1 text-xs text-foreground/70">
                      Input, brightness +{bright} ({shifted.w} × {shifted.h})
                    </figcaption>
                  </figure>
                  <figure className="min-w-0" data-out-canvas>
                    <ImgCanvas img={out} label="LBP codes as grey levels" className="rounded-md border border-border" />
                    <figcaption className="mt-1 text-xs text-foreground/70">LBP code of every pixel, shown as a grey level from 0 to 255</figcaption>
                  </figure>
                </div>
                <div className="w-full max-w-xl">
                  <p className="text-xs font-semibold text-foreground/80">Histogram of the 256 codes: the texture descriptor</p>
                  <Bars values={hist} label="LBP histogram" height={70} data="lbp-hist" />
                </div>
              </div>
            )}
          </JobView>
        </div>
      }
    />
  );
}

// ---------- integral image ----------

const II_IMG: Grid = [
  [1, 2, 0, 3, 1, 2],
  [3, 1, 2, 1, 0, 1],
  [0, 2, 4, 1, 2, 3],
  [1, 0, 1, 3, 1, 0],
  [2, 3, 1, 0, 2, 1],
  [1, 1, 2, 2, 0, 3],
];

export function IntegralOp() {
  const n = 6;
  const inp = useGridEdit(II_IMG, { min: 0, max: 255, randMax: 9 });
  const I = inp.g;
  const [clickTo, setClickTo] = useState<"rect" | "edit">("rect");
  const S: Grid = (() => {
    const out = Array.from({ length: n }, () => Array(n).fill(0));
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) out[y][x] = I[y][x] + (y ? out[y - 1][x] : 0) + (x ? out[y][x - 1] : 0) - (y && x ? out[y - 1][x - 1] : 0);
    return out;
  })();
  const [rect, setRect] = useState({ x0: 1, y0: 2, x1: 4, y1: 5 }); // inclusive pixel corners
  const [drag, setDrag] = useState<[number, number] | null>(null);
  const { x0, y0, x1, y1 } = rect;
  const Sat = (y: number, x: number) => (y < 0 || x < 0 ? 0 : S[y][x]);
  const D = Sat(y1, x1);
  const B = Sat(y0 - 1, x1);
  const Cc = Sat(y1, x0 - 1);
  const A = Sat(y0 - 1, x0 - 1);
  const fast = D - B - Cc + A;
  let direct = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) direct += I[y][x];
  const pick = (y: number, x: number) => {
    if (!drag) setDrag([y, x]);
    else {
      setRect({ x0: Math.min(drag[1], x), x1: Math.max(drag[1], x), y0: Math.min(drag[0], y), y1: Math.max(drag[0], y) });
      setDrag(null);
    }
  };
  const lookup = (y: number, x: number) => {
    if (y === y1 && x === x1) return "D";
    if (y === y0 - 1 && x === x1) return "B";
    if (y === y1 && x === x0 - 1) return "C";
    if (y === y0 - 1 && x === x0 - 1) return "A";
    return null;
  };
  const st = useStepper(4, 3);
  const parts = [`S(D) = ${D}`, `− S(B) = −${B}`, `− S(C) = −${Cc}`, `+ S(A) = +${A}`];

  const src = useSource("portrait");
  const [win, setWin] = useState<"12" | "24" | "48">("24");
  const job = useOpsJob({ op: "integral", src: src.src, win: Number(win) });

  return (
    <OpView
      title="the integral image and a Haar feature"
      idea={
        <>
          <p>The integral image S stores at every pixel the sum of all pixels above and to the left, inclusive. One pass builds it. After that, the sum of any rectangle takes 4 lookups, whatever its size.</p>
          <p>A Haar feature is the sum of one rectangle minus the sum of its neighbour, for example the dark eye band minus the brighter cheeks below. Viola and Jones computed thousands of them per window this way.</p>
        </>
      }
      formula={"S(x, y) = \\sum_{x' \\le x} \\sum_{y' \\le y} I(x', y'), \\qquad \\text{sum} = S(D) - S(B) - S(C) + S(A)"}
      lessons={[{ slug: "filters-and-features", anchor: "haar-features-and-the-viola-jones-face-detector", section: "Haar features and the Viola-Jones face detector" }]}
      code={"import cv2\nS = cv2.integral(gray)            # (h + 1) x (w + 1), a row and column of zeros first\ns = S[y1+1, x1+1] - S[y0, x1+1] - S[y1+1, x0] + S[y0, x0]\n# NumPy: S = gray.cumsum(0).cumsum(1)"}
      tryThis={<>Click two cells of the image grid to choose a new rectangle; the 4 lookups always match the direct sum. On the photo, a large window costs the same 8 lookups as a small one.</>}
      live={{
        numpy: `${PY_HEAD}\n${npArray("I", I, "int")}\nS = I.cumsum(axis=0).cumsum(axis=1)          # the integral image\nshow(S)\n\ndef at(y, x):                                 # outside the image counts as 0\n    return S[y, x] if y >= 0 and x >= 0 else 0\n\ny0, x0, y1, x1 = ${y0}, ${x0}, ${y1}, ${x1}               # the rectangle, 0-based, inclusive\nfast = at(y1, x1) - at(y0 - 1, x1) - at(y1, x0 - 1) + at(y0 - 1, x0 - 1)\nprint("4 lookups:", fast, " direct sum:", I[y0:y1 + 1, x0:x1 + 1].sum())`,
        real: "import cv2\nS = cv2.integral(gray)            # (h + 1) x (w + 1), a row and column of zeros first\ns = S[y1+1, x1+1] - S[y0, x1+1] - S[y1+1, x0] + S[y0, x0]",
      }}
      numbers={
        <div className="space-y-3">
          <Segmented label="Clicking the image" value={clickTo} options={[["rect", "chooses the rectangle"], ["edit", "changes a number"]] as const} onChange={(v) => { setClickTo(v); setDrag(null); }} data="ii-click" />
          <p className="text-xs text-foreground/70">{clickTo === "edit" ? "Click a number of the image to change it; S and the sums follow." : drag ? "Now click the opposite corner." : "Click a cell of the image to start a new rectangle, then click the opposite corner."}</p>
          <StepControls st={st} label="Lookup" />
          <div className="flex flex-wrap items-start gap-4">
            <GridBox title={<>Image I<EditedBadge on={inp.edited} /></>}>
              <NumGrid
                grid={I}
                label="Image"
                range={[0, Math.max(4, ...I.flat())]}
                onCell={clickTo === "rect" ? pick : undefined}
                edit={clickTo === "edit" ? inp.edit : undefined}
                cell={(y, x) => (drag && drag[0] === y && drag[1] === x ? { ring: OUT } : y >= y0 && y <= y1 && x >= x0 && x <= x1 ? { ring: WIN } : undefined)}
                data="ii-image"
              />
              <GridTools e={inp} label="image" data="ii-image" />
            </GridBox>
            <GridBox title="Integral image S (A, B, C, D outlined)">
              <NumGrid
                grid={S}
                label="Integral image"
                shade="none"
                cell={(y, x) => {
                  const l = lookup(y, x);
                  const order = ["D", "B", "C", "A"];
                  if (!l) return undefined;
                  const idx = order.indexOf(l);
                  return idx <= st.i ? { ring: l === "D" || l === "A" ? OUT : "#ec4899", bold: true } : undefined;
                }}
                data="ii-s"
              />
            </GridBox>
          </div>
          <Arithmetic>
            <div>
              Rectangle rows {y0 + 1} to {y1 + 1}, columns {x0 + 1} to {x1 + 1} ({(y1 - y0 + 1) * (x1 - x0 + 1)} pixels). Lookups outside the image count as 0.
            </div>
            <div data-ii-fast={fast}>
              {parts.slice(0, st.i + 1).join(" ")}
              {st.i === 3 && (
                <>
                  {" "}
                  = <b>{fast}</b>
                </>
              )}
            </div>
            <div data-ii-direct={direct}>Direct sum of the {(y1 - y0 + 1) * (x1 - x0 + 1)} pixels: {direct}</div>
          </Arithmetic>
          {st.i === 3 && fast === direct && (
            <Verdict tone="good" title="Same sum, 4 lookups.">
              The direct sum needs one addition per pixel; the integral image needs 3 additions for any size.
            </Verdict>
          )}
        </div>
      }
      image={
        <div className="space-y-2">
          <SourcePicker src={src} />
          <Segmented label="Window" value={win} options={[["12", "12 px"], ["24", "24 px"], ["48", "48 px"]] as const} onChange={setWin} data="ii-win" />
          <JobView state={job} aspect={src.aspect}>
            {(d) => <HaarView d={d} />}
          </JobView>
        </div>
      }
    />
  );
}
