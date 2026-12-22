// The steps of the OpenCV lab: what each one does in TypeScript, its parameters,
// and the matching line of Python/OpenCV code.
import type { Img, Shape } from "./imgproc";
import {
  adaptiveMean,
  canny,
  components,
  drawRect,
  gaussianBlur,
  grayToRgb,
  invert,
  medianBlur,
  morph,
  otsu,
  structuringElement,
  threshold,
  toGray,
} from "./imgproc";
import {
  applyLut,
  applyMask,
  bilateral,
  countWhite,
  drawLine,
  drawNumber,
  gammaLut,
  houghLines,
  hueMask,
  polygonMask,
  quadCorners,
  toHsv,
  unsharpMask,
  warpPerspectiveInv,
} from "./imgproc";
import { homographyFrom4 } from "./geometry";

export type Op =
  | "gray"
  | "blur"
  | "median"
  | "threshold"
  | "adaptive"
  | "canny"
  | "erode"
  | "dilate"
  | "open"
  | "close"
  | "invert"
  | "objects"
  // added for the Image lab of the playground (not in OP_ORDER, so the lesson lab is unchanged)
  | "bilateral"
  | "unsharp"
  | "gamma"
  | "hsv"
  | "roi"
  | "hough"
  | "warp"
  | "measure";

export type Params = Record<string, number>;

export type Step = { id: number; op: Op; params: Params };

export type ParamSpec = {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  /** Shown instead of the slider value, for choices such as the kernel shape. */
  names?: string[];
  /** Hide this slider when the function returns false (for example the value when Otsu is on). */
  when?: (p: Params) => boolean;
};

export const SHAPES: Shape[] = ["rect", "ellipse", "cross"];
const SHAPE_CONST = ["cv2.MORPH_RECT", "cv2.MORPH_ELLIPSE", "cv2.MORPH_CROSS"];

const MORPH_PARAMS: ParamSpec[] = [
  { key: "shape", label: "Kernel shape", min: 0, max: 2, step: 1, names: ["rectangle", "ellipse", "cross"] },
  { key: "k", label: "Kernel size", min: 3, max: 9, step: 2 },
  { key: "it", label: "Iterations", min: 1, max: 3, step: 1 },
];

export type OpInfo = {
  label: string;
  note: string;
  defaults: Params;
  params: ParamSpec[];
  /** The step works on one channel: a color input is converted to gray first. */
  needsGray?: boolean;
};

export const OPS: Record<Op, OpInfo> = {
  gray: { label: "Gray", note: "0.299 R + 0.587 G + 0.114 B", defaults: {}, params: [] },
  blur: {
    label: "Gaussian blur",
    note: "smooths noise before thresholds and edges",
    defaults: { k: 5 },
    params: [{ key: "k", label: "Kernel size", min: 3, max: 15, step: 2 }],
  },
  median: {
    label: "Median blur",
    note: "removes salt-and-pepper specks",
    defaults: { k: 5 },
    params: [{ key: "k", label: "Kernel size", min: 3, max: 9, step: 2 }],
  },
  threshold: {
    label: "Threshold",
    note: "one value for the whole image",
    defaults: { otsu: 1, t: 128 },
    needsGray: true,
    params: [
      { key: "otsu", label: "Method", min: 0, max: 1, step: 1, names: ["fixed value", "Otsu (automatic)"] },
      { key: "t", label: "Threshold value", min: 0, max: 255, step: 1, when: (p) => !p.otsu },
    ],
  },
  adaptive: {
    label: "Adaptive threshold",
    note: "one threshold per neighbourhood: copes with uneven light",
    defaults: { block: 71, C: -10 },
    needsGray: true,
    params: [
      { key: "block", label: "Block size", min: 3, max: 101, step: 2 },
      { key: "C", label: "C (subtracted from the local mean)", min: -30, max: 30, step: 1 },
    ],
  },
  canny: {
    label: "Canny edges",
    note: "thin edges, with a low and a high threshold",
    defaults: { low: 50, high: 150 },
    needsGray: true,
    params: [
      { key: "low", label: "Low threshold", min: 0, max: 400, step: 5 },
      { key: "high", label: "High threshold", min: 0, max: 600, step: 5 },
    ],
  },
  erode: { label: "Erode", note: "shrinks white regions", defaults: { shape: 1, k: 3, it: 1 }, params: MORPH_PARAMS },
  dilate: { label: "Dilate", note: "grows white regions", defaults: { shape: 1, k: 3, it: 1 }, params: MORPH_PARAMS },
  open: { label: "Open", note: "erode, then dilate: removes specks", defaults: { shape: 1, k: 5, it: 1 }, params: MORPH_PARAMS },
  close: { label: "Close", note: "dilate, then erode: fills holes", defaults: { shape: 1, k: 5, it: 1 }, params: MORPH_PARAMS },
  invert: { label: "Invert", note: "255 minus each value: black becomes white", defaults: {}, params: [] },
  objects: {
    label: "Find objects",
    note: "connected white regions, with boxes and a count",
    defaults: { minArea: 150 },
    needsGray: true,
    params: [{ key: "minArea", label: "Minimum area (pixels)", min: 0, max: 1000, step: 10 }],
  },
  bilateral: {
    label: "Bilateral filter",
    note: "smooths flat areas but keeps edges sharp",
    defaults: { d: 9, sc: 50, ss: 7 },
    params: [
      { key: "d", label: "Neighbourhood diameter", min: 3, max: 15, step: 2 },
      { key: "sc", label: "sigmaColor (how different a colour may be)", min: 5, max: 150, step: 5 },
      { key: "ss", label: "sigmaSpace (how far a neighbour may be)", min: 1, max: 15, step: 1 },
    ],
  },
  unsharp: {
    label: "Unsharp mask",
    note: "adds back the fine detail: sharper edges",
    defaults: { sigma: 2, amount: 1.5 },
    params: [
      { key: "sigma", label: "Blur sigma (size of the detail)", min: 0.5, max: 5, step: 0.1 },
      { key: "amount", label: "Amount", min: 0, max: 4, step: 0.1 },
    ],
  },
  gamma: {
    label: "Gamma",
    note: "below 1 brightens the shadows, above 1 darkens them",
    defaults: { g: 0.6 },
    params: [{ key: "g", label: "Gamma", min: 0.2, max: 3, step: 0.05 }],
  },
  hsv: {
    label: "Hue range mask",
    note: "white where the colour is in the hue range (HSV)",
    defaults: { lo: 170, hi: 8, s: 120, v: 60 },
    params: [
      { key: "lo", label: "Hue from (0 to 179)", min: 0, max: 179, step: 1 },
      { key: "hi", label: "Hue to (wraps past 179 for red)", min: 0, max: 179, step: 1 },
      { key: "s", label: "Minimum saturation", min: 0, max: 255, step: 5 },
      { key: "v", label: "Minimum brightness (value)", min: 0, max: 255, step: 5 },
    ],
  },
  roi: {
    label: "Region of interest",
    note: "keeps only a trapezoid in front of the car",
    defaults: { top: 45, tw: 10 },
    needsGray: true,
    params: [
      { key: "top", label: "Top of the region (% of the height)", min: 10, max: 90, step: 1 },
      { key: "tw", label: "Width at the top (% of the width)", min: 2, max: 100, step: 1 },
    ],
  },
  hough: {
    label: "Hough lines",
    note: "straight lines that many edge pixels vote for",
    defaults: { t: 60, n: 6 },
    needsGray: true,
    params: [
      { key: "t", label: "Votes needed", min: 10, max: 200, step: 5 },
      { key: "n", label: "Lines to draw (strongest first)", min: 1, max: 20, step: 1 },
    ],
  },
  warp: {
    label: "Straighten the largest shape",
    note: "finds the 4 corners of the largest white region and warps it flat",
    defaults: {},
    needsGray: true,
    params: [],
  },
  measure: {
    label: "Measure objects",
    note: "connected white regions, numbered, with their areas",
    defaults: { minArea: 150 },
    needsGray: true,
    params: [{ key: "minArea", label: "Minimum area (pixels)", min: 0, max: 1000, step: 10 }],
  },
};

/** The extra steps of the Image lab, in menu order (the lesson lab keeps using OP_ORDER). */
export const LAB_OP_ORDER: Op[] = ["bilateral", "unsharp", "gamma", "hsv", "roi", "hough", "warp", "measure"];

/** Number formatting for generated code: at most 2 decimals, no trailing zeros. */
const num = (v: number) => String(Math.round(v * 100) / 100);

/** The trapezoid of the region-of-interest step, with the same integer rounding as the Python code. */
export function roiPolygon(w: number, h: number, p: Params) {
  const y = Math.trunc((h * p.top) / 100);
  const x1 = Math.trunc(w * (0.5 - p.tw / 200));
  const x2 = Math.trunc(w * (0.5 + p.tw / 200));
  return [
    { x: 0, y: h - 1 },
    { x: w - 1, y: h - 1 },
    { x: x2, y },
    { x: x1, y },
  ];
}

export const OP_ORDER: Op[] = ["gray", "blur", "median", "threshold", "adaptive", "canny", "erode", "dilate", "open", "close", "invert", "objects"];

export type StageResult = {
  /** What the step shows: its output, or for "Find objects" the source with boxes. */
  view: Img;
  /** What the next step receives. */
  next: Img;
  /** A short line of information, such as the Otsu threshold or the number of objects. */
  info?: string;
  count?: number;
  /** For "Measure objects": one row per object, numbered as in the picture. */
  rows?: { n: number; area: number; w: number; h: number }[];
};

const BOX_COLORS: [number, number, number][] = [
  [52, 211, 153],
  [34, 211, 238],
  [251, 191, 36],
  [244, 114, 182],
  [167, 139, 250],
];

function morphStep(img: Img, p: Params, kind: "erode" | "dilate" | "open" | "close"): Img {
  const se = structuringElement(SHAPES[p.shape] ?? "ellipse", p.k);
  const first = kind === "erode" || kind === "open" ? "erode" : "dilate";
  const second = first === "erode" ? "dilate" : "erode";
  const a = morph(img, se, p.k, first, p.it);
  return kind === "open" || kind === "close" ? morph(a, se, p.k, second, p.it) : a;
}

export function runStep(step: Step, input: Img, source: Img): StageResult {
  const p = step.params;
  const info = OPS[step.op];
  const img = info.needsGray ? toGray(input) : input;
  switch (step.op) {
    case "gray":
      return { view: toGray(input), next: toGray(input) };
    case "blur": {
      const out = gaussianBlur(img, p.k);
      return { view: out, next: out };
    }
    case "median": {
      const out = medianBlur(img, p.k);
      return { view: out, next: out };
    }
    case "threshold": {
      const t = p.otsu ? otsu(img) : p.t;
      const out = threshold(img, t);
      return { view: out, next: out, info: p.otsu ? `Otsu picked ${t}` : undefined };
    }
    case "adaptive": {
      const out = adaptiveMean(img, p.block, p.C);
      return { view: out, next: out };
    }
    case "canny": {
      const out = canny(img, Math.min(p.low, p.high), Math.max(p.low, p.high));
      return { view: out, next: out };
    }
    case "erode":
    case "dilate":
    case "open":
    case "close": {
      const out = morphStep(img, p, step.op);
      return { view: out, next: out };
    }
    case "invert": {
      const out = invert(img);
      return { view: out, next: out };
    }
    case "objects": {
      const { comps } = components(img);
      const kept = comps.filter((c) => c.area >= p.minArea);
      const drawn = grayToRgb(source);
      const view: Img = { ...drawn, data: new Uint8ClampedArray(drawn.data) };
      kept.forEach((c, i) => drawRect(view, c.x0, c.y0, c.x1, c.y1, BOX_COLORS[i % BOX_COLORS.length], 2));
      const small = comps.length - kept.length;
      return {
        view,
        next: img,
        count: kept.length,
        info: `${kept.length} object${kept.length === 1 ? "" : "s"}` + (small ? `, ${small} smaller region${small === 1 ? "" : "s"} ignored` : ""),
      };
    }
    case "bilateral": {
      const out = bilateral(img, p.d, p.sc, p.ss);
      return { view: out, next: out };
    }
    case "unsharp": {
      const out = unsharpMask(img, p.sigma, p.amount);
      return { view: out, next: out };
    }
    case "gamma": {
      const out = applyLut(img, gammaLut(p.g));
      return { view: out, next: out };
    }
    case "hsv": {
      // a mask needs colour: after a gray step, the original photo is used (as in the Python code)
      const color = input.c === 3 ? input : source;
      const mask = hueMask(toHsv(color), p.lo, p.hi, p.s, p.v);
      const share = (100 * countWhite(mask)) / mask.data.length;
      return { view: applyMask(color, mask), next: mask, info: `${share.toFixed(1)} % of the pixels are in the range` };
    }
    case "roi": {
      const mask = polygonMask(img.w, img.h, roiPolygon(img.w, img.h, p));
      const out = applyMask(img, mask);
      return { view: out, next: out };
    }
    case "hough": {
      const lines = houghLines(img, p.t).slice(0, p.n);
      const drawn = grayToRgb(source);
      const view: Img = { ...drawn, data: new Uint8ClampedArray(drawn.data) };
      for (const { rho, theta } of lines) {
        const a = Math.cos(theta);
        const b = Math.sin(theta);
        const x0 = a * rho;
        const y0 = b * rho;
        drawLine(view, Math.trunc(x0 - 1000 * b), Math.trunc(y0 + 1000 * a), Math.trunc(x0 + 1000 * b), Math.trunc(y0 - 1000 * a), [52, 211, 153], 2);
      }
      return { view, next: img, info: `${lines.length} line${lines.length === 1 ? "" : "s"} drawn` };
    }
    case "warp": {
      const corners = quadCorners(img);
      if (!corners) return { view: source, next: source, info: "no white region found" };
      const dist = (a: number, b: number) => Math.hypot(corners[a].x - corners[b].x, corners[a].y - corners[b].y);
      const W = Math.max(2, Math.trunc(Math.max(dist(0, 1), dist(3, 2))));
      const H = Math.max(2, Math.trunc(Math.max(dist(0, 3), dist(1, 2))));
      const dst = [
        { x: 0, y: 0 },
        { x: W - 1, y: 0 },
        { x: W - 1, y: H - 1 },
        { x: 0, y: H - 1 },
      ];
      const Minv = homographyFrom4(dst, corners);
      if (!Minv) return { view: source, next: source, info: "the 4 corners do not form a shape" };
      const out = warpPerspectiveInv(source, Minv, W, H);
      return { view: out, next: out, info: `corners ${corners.map((c) => `(${c.x}, ${c.y})`).join(", ")}, flat size ${W} × ${H}` };
    }
    case "measure": {
      const { comps } = components(img);
      const kept = comps.filter((c) => c.area >= p.minArea);
      const drawn = grayToRgb(source);
      const view: Img = { ...drawn, data: new Uint8ClampedArray(drawn.data) };
      const rows = kept.map((c, i) => ({ n: i + 1, area: c.area, w: c.x1 - c.x0 + 1, h: c.y1 - c.y0 + 1 }));
      kept.forEach((c, i) => {
        const col = BOX_COLORS[i % BOX_COLORS.length];
        drawRect(view, c.x0, c.y0, c.x1, c.y1, col, 2);
        drawNumber(view, c.x0 + 3, c.y0 + 3, i + 1, col, 2);
      });
      const total = kept.reduce((s, c) => s + c.area, 0);
      return {
        view,
        next: img,
        count: kept.length,
        rows,
        info: `${kept.length} object${kept.length === 1 ? "" : "s"}, ${total} pixels in total`,
      };
    }
  }
}

/** Options for the generated script of the Image lab; without them the lesson lab's code is unchanged. */
export type CodeOptions = {
  /** Width and height of the image, for the comment on the cv2.imread line. */
  size?: [number, number];
  /** Also save the result with cv2.imwrite under this name. */
  save?: string;
};

/** Python/OpenCV code for the pipeline, line by line. */
export function pipelineCode(steps: Step[], file: string, opts: CodeOptions = {}): string {
  const size = opts.size ? `${opts.size[1]} x ${opts.size[0]} x 3` : "240 x 320 x 3";
  const lines = [
    "import cv2",
    "",
    `original = cv2.imread("${file}")   # BGR, ${size}`,
    "img = original.copy()",
  ];
  if (steps.some((s) => LAB_OP_ORDER.includes(s.op))) lines.splice(1, 0, "import numpy as np");
  let showResult = false;
  let channels = 3;
  let kernelLine = "";
  for (const s of steps) {
    const p = s.params;
    const info = OPS[s.op];
    if (info.needsGray && channels === 3) {
      lines.push("img = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)   # the next step needs one channel");
      channels = 1;
    }
    switch (s.op) {
      case "gray":
        if (channels === 3) lines.push("img = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)");
        channels = 1;
        break;
      case "blur":
        lines.push(`img = cv2.GaussianBlur(img, (${p.k}, ${p.k}), 0)`);
        break;
      case "median":
        lines.push(`img = cv2.medianBlur(img, ${p.k})`);
        break;
      case "threshold":
        lines.push(
          p.otsu
            ? "t, img = cv2.threshold(img, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)"
            : `t, img = cv2.threshold(img, ${p.t}, 255, cv2.THRESH_BINARY)`,
        );
        break;
      case "adaptive":
        lines.push(`img = cv2.adaptiveThreshold(img, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY, ${p.block}, ${p.C})`);
        break;
      case "canny":
        lines.push(`img = cv2.Canny(img, ${Math.min(p.low, p.high)}, ${Math.max(p.low, p.high)})`);
        break;
      case "erode":
      case "dilate":
      case "open":
      case "close": {
        const k = `kernel = cv2.getStructuringElement(${SHAPE_CONST[p.shape] ?? SHAPE_CONST[1]}, (${p.k}, ${p.k}))`;
        if (k !== kernelLine) {
          lines.push(k);
          kernelLine = k;
        }
        const it = p.it > 1 ? `, iterations=${p.it}` : "";
        if (s.op === "erode" || s.op === "dilate") lines.push(`img = cv2.${s.op}(img, kernel${it})`);
        else lines.push(`img = cv2.morphologyEx(img, cv2.MORPH_${s.op.toUpperCase()}, kernel${it})`);
        break;
      }
      case "invert":
        lines.push("img = cv2.bitwise_not(img)");
        break;
      case "objects":
        lines.push(
          "n, labels, stats, centroids = cv2.connectedComponentsWithStats(img)   # label 0 is the background",
          `boxes = [s for s in stats[1:] if s[cv2.CC_STAT_AREA] >= ${p.minArea}]`,
          "result = original.copy()",
          "for x, y, w, h, area in boxes:",
          "    cv2.rectangle(result, (x, y), (x + w - 1, y + h - 1), (0, 255, 0), 2)",
          'print(len(boxes), "objects")',
        );
        showResult = true;
        break;
      case "bilateral":
        lines.push(`img = cv2.bilateralFilter(img, ${p.d}, ${p.sc}, ${p.ss})`);
        break;
      case "unsharp":
        lines.push(
          `blurred = cv2.GaussianBlur(img, (0, 0), ${num(p.sigma)})`,
          `img = cv2.addWeighted(img, ${num(1 + p.amount)}, blurred, ${num(-p.amount)}, 0)   # image + ${num(p.amount)} x (image - blurred)`,
        );
        break;
      case "gamma":
        lines.push(
          `lut = np.clip(np.round(255 * (np.arange(256) / 255) ** ${num(p.g)}), 0, 255).astype(np.uint8)`,
          "img = cv2.LUT(img, lut)",
        );
        break;
      case "hsv": {
        const color = channels === 3 ? "img" : "original";
        lines.push(`color = ${color}`, "hsv = cv2.cvtColor(color, cv2.COLOR_BGR2HSV)   # H is 0..179, S and V 0..255");
        if (p.lo <= p.hi) lines.push(`mask = cv2.inRange(hsv, (${p.lo}, ${p.s}, ${p.v}), (${p.hi}, 255, 255))`);
        else
          lines.push(
            "# the hue range wraps around 179 to 0 (red), so it takes two ranges",
            `mask = cv2.bitwise_or(cv2.inRange(hsv, (${p.lo}, ${p.s}, ${p.v}), (179, 255, 255)),`,
            `                      cv2.inRange(hsv, (0, ${p.s}, ${p.v}), (${p.hi}, 255, 255)))`,
          );
        lines.push("result = cv2.bitwise_and(color, color, mask=mask)   # only the pixels in the range", "img = mask");
        channels = 1;
        showResult = true;
        break;
      }
      case "roi":
        lines.push(
          "h, w = img.shape[:2]",
          `top, x1, x2 = int(h * ${num(p.top / 100)}), int(w * ${num(0.5 - p.tw / 200)}), int(w * ${num(0.5 + p.tw / 200)})`,
          "region = np.array([[(0, h - 1), (w - 1, h - 1), (x2, top), (x1, top)]], dtype=np.int32)",
          "mask = np.zeros_like(img)",
          "cv2.fillPoly(mask, region, 255)",
          "img = cv2.bitwise_and(img, mask)   # keep only the road in front",
        );
        break;
      case "hough":
        lines.push(
          `lines = cv2.HoughLines(img, 1, np.pi / 180, ${p.t})   # rho step 1 pixel, angle step 1 degree`,
          "result = original.copy()",
          `lines = [] if lines is None else lines[:${p.n}, 0]   # the strongest first`,
          "for rho, theta in lines:",
          "    a, b = np.cos(theta), np.sin(theta)",
          "    x0, y0 = a * rho, b * rho",
          "    cv2.line(result, (int(x0 - 1000 * b), int(y0 + 1000 * a)), (int(x0 + 1000 * b), int(y0 - 1000 * a)), (153, 211, 52), 2)",
          'print(len(lines), "lines")',
        );
        showResult = true;
        break;
      case "warp":
        lines.push(
          "contours, _ = cv2.findContours(img, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)",
          "c = max(contours, key=cv2.contourArea).reshape(-1, 2)   # the largest shape",
          "s, d = c.sum(axis=1), np.diff(c, axis=1).ravel()   # x + y and y - x",
          "corners = np.float32([c[np.argmin(s)], c[np.argmin(d)], c[np.argmax(s)], c[np.argmax(d)]])   # TL, TR, BR, BL",
          "W = int(max(np.linalg.norm(corners[0] - corners[1]), np.linalg.norm(corners[3] - corners[2])))",
          "H = int(max(np.linalg.norm(corners[0] - corners[3]), np.linalg.norm(corners[1] - corners[2])))",
          "M = cv2.getPerspectiveTransform(corners, np.float32([[0, 0], [W - 1, 0], [W - 1, H - 1], [0, H - 1]]))",
          "img = cv2.warpPerspective(original, M, (W, H))   # the shape, seen straight from above",
        );
        channels = 3;
        showResult = false;
        break;
      case "measure":
        lines.push(
          "n, labels, stats, centroids = cv2.connectedComponentsWithStats(img)   # label 0 is the background",
          "result = original.copy()",
          "k = 0",
          "for x, y, bw, bh, area in stats[1:]:",
          `    if area < ${p.minArea}:`,
          "        continue",
          "    k += 1",
          "    cv2.rectangle(result, (x, y), (x + bw - 1, y + bh - 1), (153, 211, 52), 2)",
          "    cv2.putText(result, str(k), (x + 3, y + 14), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (153, 211, 52), 1)",
          '    print(f"object {k}: area {area} pixels, box {bw} x {bh}")',
        );
        showResult = true;
        break;
    }
  }
  const out = showResult ? "result" : "img";
  if (opts.save) lines.push("", `cv2.imwrite("${opts.save}", ${out})`);
  lines.push(
    "",
    "import matplotlib.pyplot as plt",
    showResult
      ? "plt.imshow(cv2.cvtColor(result, cv2.COLOR_BGR2RGB))"
      : channels === 1
        ? 'plt.imshow(img, cmap="gray")'
        : "plt.imshow(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))",
    'plt.axis("off")',
    "plt.show()",
  );
  return lines.join("\n");
}
