// The operations of the Filters mode: what each does (TypeScript), its sliders, its kernel,
// the matching OpenCV Python lines, and the lesson that explains it.
import type { Img, MorphOp } from "../../demos/opencv/imgproc";
import {
  addGaussianNoise,
  addSaltPepper,
  applyLut,
  applyMask,
  adaptiveGaussian,
  adaptiveMean,
  bilateral,
  blank,
  boxBlur,
  brightnessContrast,
  canny,
  clahe,
  convertScaleAbs,
  crop,
  equalizeHist,
  filter2DF,
  flip,
  gammaLut,
  gaussianBlur,
  gaussianBlurSigma,
  gaussianKernel1d,
  hueMask,
  invert,
  laplacianF,
  medianBlur,
  morphEx,
  otsu,
  resize,
  rotationMatrix,
  saturateImg,
  sizeForSigma,
  sobelF,
  structuringElement,
  thresholdBinary,
  toGray,
  toHsv,
  unsharpMask,
  warpAffine,
} from "../../demos/opencv/imgproc";
import type { ParamSpec, Params } from "../../demos/opencv/pipeline";
import { SHAPES } from "../../demos/opencv/pipeline";
import type { Kernel } from "../../demos/vision/image";
import { seeded } from "../../demos/ui";

export type GroupId = "smooth" | "sharpen" | "edges" | "threshold" | "morph" | "color" | "geometry" | "noise" | "custom";

export const GROUPS: { id: GroupId; label: string }[] = [
  { id: "smooth", label: "Smoothing" },
  { id: "sharpen", label: "Sharpening" },
  { id: "edges", label: "Edges" },
  { id: "threshold", label: "Thresholds" },
  { id: "morph", label: "Morphology" },
  { id: "color", label: "Colour and light" },
  { id: "geometry", label: "Geometry" },
  { id: "noise", label: "Noise" },
  { id: "custom", label: "Your own kernel" },
];

/** Lesson slugs; the page shows "Lesson N, title" from the course list. */
export type LessonSlug = "convolutions" | "filters-and-features" | "opencv-image-processing";

export type CodeCtx = { w: number; h: number };

export type RunResult = { out: Img; info?: string; mark?: number };

export type FilterOp = {
  id: string;
  group: GroupId;
  label: string;
  /** One plain sentence: what it does. */
  about: string;
  lesson: LessonSlug;
  defaults: Params;
  params: ParamSpec[];
  /** Works on one channel: a colour input is converted to gray first (and the code says so). */
  gray?: boolean;
  /** Slow enough to wait 100 ms after the last slider move before computing. */
  heavy?: boolean | ((p: Params) => boolean);
  kernels?: (p: Params) => { label: string; kernel: Kernel }[];
  presets?: { label: string; params: Params }[];
  run: (img: Img, p: Params) => RunResult;
  /** Python lines that turn `img` into `out`. */
  code: (p: Params, ctx: CodeCtx) => string[];
};

const n2 = (v: number) => String(Math.round(v * 100) / 100);
const SHAPE_CONST = ["cv2.MORPH_RECT", "cv2.MORPH_ELLIPSE", "cv2.MORPH_CROSS"];
const outer = (a: number[], label: string) => ({ label, kernel: { size: a.length, data: a.flatMap((u) => a.map((v) => u * v)) } });

const pyKernel = (k: number[], size = 3) => {
  const rows: string[] = [];
  for (let i = 0; i < size; i++) rows.push(`[${k.slice(i * size, i * size + size).map(n2).join(", ")}]`);
  return `kernel = np.array([${rows.join(", ")}], dtype=np.float32)`;
};

const SOBEL_X = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
const SOBEL_Y = [-1, -2, -1, 0, 0, 0, 1, 2, 1];
const SCHARR_X = [-3, 0, 3, -10, 0, 10, -3, 0, 3];
const SCHARR_Y = [-3, -10, -3, 0, 0, 0, 3, 10, 3];

const DIR: ParamSpec = { key: "dir", label: "Direction", min: 0, max: 1, step: 1, names: ["x: vertical edges", "y: horizontal edges"] };
const ALPHA = (max: number): ParamSpec => ({ key: "alpha", label: "Display scale (alpha)", min: 0.05, max, step: 0.05 });

const MORPH_PARAMS: ParamSpec[] = [
  { key: "bin", label: "Work on", min: 0, max: 1, step: 1, names: ["the gray photo", "a black-and-white mask (Otsu)"] },
  { key: "shape", label: "Kernel shape", min: 0, max: 2, step: 1, names: ["rectangle", "ellipse", "cross"] },
  { key: "k", label: "Kernel size", min: 3, max: 11, step: 2 },
  { key: "it", label: "Iterations", min: 1, max: 3, step: 1 },
];

function morphOp(id: MorphOp, label: string, about: string, bin: number, k: number): FilterOp {
  return {
    id,
    group: "morph",
    label,
    about,
    lesson: "opencv-image-processing",
    defaults: { bin, shape: 1, k, it: 1 },
    params: MORPH_PARAMS,
    gray: true,
    heavy: (p) => p.k * p.it > 9,
    kernels: (p) => [
      { label: `Structuring element ${p.k} × ${p.k}`, kernel: { size: p.k, data: structuringElement(SHAPES[p.shape], p.k) } },
    ],
    run: (img, p) => {
      const src = p.bin ? thresholdBinary(img, otsu(img), false) : img;
      return { out: morphEx(src, SHAPES[p.shape], p.k, id, p.it) };
    },
    code: (p) => {
      const lines: string[] = [];
      if (p.bin) lines.push("_, img = cv2.threshold(img, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)   # black and white first");
      lines.push(`kernel = cv2.getStructuringElement(${SHAPE_CONST[p.shape]}, (${p.k}, ${p.k}))`);
      const it = p.it > 1 ? `, iterations=${p.it}` : "";
      if (id === "erode" || id === "dilate") lines.push(`out = cv2.${id}(img, kernel${it})`);
      else lines.push(`out = cv2.morphologyEx(img, cv2.MORPH_${id.toUpperCase()}, kernel${it})`);
      return lines;
    },
  };
}

export const HUE_PRESETS: { label: string; params: Params }[] = [
  { label: "Red", params: { lo: 170, hi: 8, s: 100, v: 50 } },
  { label: "Orange", params: { lo: 9, hi: 20, s: 100, v: 50 } },
  { label: "Yellow", params: { lo: 21, hi: 34, s: 100, v: 50 } },
  { label: "Green", params: { lo: 35, hi: 85, s: 80, v: 40 } },
  { label: "Blue", params: { lo: 95, hi: 130, s: 80, v: 40 } },
  { label: "Purple", params: { lo: 131, hi: 165, s: 60, v: 40 } },
];

export const CUSTOM_PRESETS: { label: string; k: number[] }[] = [
  { label: "Identity", k: [0, 0, 0, 0, 1, 0, 0, 0, 0] },
  { label: "Box blur", k: Array(9).fill(1 / 9) },
  { label: "Sharpen", k: [0, -1, 0, -1, 5, -1, 0, -1, 0] },
  { label: "Outline", k: [-1, -1, -1, -1, 8, -1, -1, -1, -1] },
  { label: "Emboss", k: [-2, -1, 0, -1, 1, 1, 0, 1, 2] },
  { label: "Prewitt x", k: [-1, 0, 1, -1, 0, 1, -1, 0, 1] },
  { label: "Sobel y", k: SOBEL_Y },
  { label: "Motion blur", k: [1 / 3, 0, 0, 0, 1 / 3, 0, 0, 0, 1 / 3] },
];

const customKernel = (p: Params) => Array.from({ length: 9 }, (_, i) => p[`k${i}`] ?? 0);

export const FILTER_OPS: FilterOp[] = [
  // ---------- smoothing ----------
  {
    id: "box",
    group: "smooth",
    label: "Box blur",
    about: "Each output pixel is the plain average of the k × k pixels around it.",
    lesson: "convolutions",
    defaults: { k: 5 },
    params: [{ key: "k", label: "Kernel size k", min: 3, max: 15, step: 2 }],
    kernels: (p) => [{ label: `Kernel ${p.k} × ${p.k}`, kernel: { size: p.k, data: Array(p.k * p.k).fill(1 / (p.k * p.k)) } }],
    run: (img, p) => ({ out: boxBlur(img, p.k) }),
    code: (p) => [`out = cv2.blur(img, (${p.k}, ${p.k}))`],
  },
  {
    id: "gaussian",
    group: "smooth",
    label: "Gaussian blur",
    about: "A weighted average where near pixels count more than far ones; a larger sigma gives a stronger blur.",
    lesson: "filters-and-features",
    defaults: { k: 5, sigma: 1.2 },
    params: [
      { key: "k", label: "Kernel size k", min: 3, max: 15, step: 2 },
      { key: "sigma", label: "Sigma (0 picks it from the size)", min: 0, max: 5, step: 0.1 },
    ],
    kernels: (p) => [outer(gaussianKernel1d(p.k, p.sigma), `Kernel ${p.k} × ${p.k}`)],
    run: (img, p) => ({ out: p.sigma > 0 ? gaussianBlurSigma(img, p.k, p.sigma) : gaussianBlur(img, p.k) }),
    code: (p) => [`out = cv2.GaussianBlur(img, (${p.k}, ${p.k}), ${n2(p.sigma)})`],
  },
  {
    id: "median",
    group: "smooth",
    label: "Median blur",
    about: "Sorts the k × k pixels around each pixel and keeps the middle one, so single specks vanish and edges stay sharp.",
    lesson: "filters-and-features",
    defaults: { k: 5 },
    params: [{ key: "k", label: "Window size k", min: 3, max: 9, step: 2 }],
    run: (img, p) => ({ out: medianBlur(img, p.k) }),
    code: (p) => [`out = cv2.medianBlur(img, ${p.k})`],
  },
  {
    id: "bilateral",
    group: "smooth",
    label: "Bilateral filter",
    about: "Averages only the neighbours that are close and have a similar colour, so it smooths skin and walls but keeps edges.",
    lesson: "opencv-image-processing",
    defaults: { d: 9, sc: 60, ss: 6 },
    params: [
      { key: "d", label: "Diameter d", min: 3, max: 15, step: 2 },
      { key: "sc", label: "sigmaColor: how different a colour may be", min: 5, max: 200, step: 5 },
      { key: "ss", label: "sigmaSpace: how far a neighbour may be", min: 1, max: 20, step: 1 },
    ],
    heavy: true,
    run: (img, p) => ({ out: bilateral(img, p.d, p.sc, p.ss) }),
    code: (p) => [`out = cv2.bilateralFilter(img, ${p.d}, ${p.sc}, ${p.ss})`],
  },
  // ---------- sharpening ----------
  {
    id: "sharpen",
    group: "sharpen",
    label: "Sharpen kernel",
    about: "The image plus a multiple of its edges: the centre counts 1 + 4a, the four neighbours count -a.",
    lesson: "convolutions",
    defaults: { a: 1 },
    params: [{ key: "a", label: "Strength a", min: 0, max: 3, step: 0.1 }],
    kernels: (p) => [{ label: "Kernel 3 × 3", kernel: { size: 3, data: [0, -p.a, 0, -p.a, 1 + 4 * p.a, -p.a, 0, -p.a, 0] } }],
    run: (img, p) => ({
      out: saturateImg(filter2DF(img, [0, -p.a, 0, -p.a, 1 + 4 * p.a, -p.a, 0, -p.a, 0], 3), img.w, img.h, img.c),
    }),
    code: (p) => [pyKernel([0, -p.a, 0, -p.a, 1 + 4 * p.a, -p.a, 0, -p.a, 0]), "out = cv2.filter2D(img, -1, kernel)"],
  },
  {
    id: "unsharp",
    group: "sharpen",
    label: "Unsharp mask",
    about: "Blurs a copy, subtracts it to get the fine detail, and adds that detail back amount times: what photo apps call sharpening.",
    lesson: "filters-and-features",
    defaults: { sigma: 2, amount: 1.5 },
    params: [
      { key: "sigma", label: "Blur sigma (size of the detail)", min: 0.5, max: 5, step: 0.1 },
      { key: "amount", label: "Amount", min: 0, max: 4, step: 0.1 },
    ],
    run: (img, p) => ({ out: unsharpMask(img, p.sigma, p.amount) }),
    code: (p) => [
      `blurred = cv2.GaussianBlur(img, (0, 0), ${n2(p.sigma)})   # kernel size ${sizeForSigma(p.sigma)} x ${sizeForSigma(p.sigma)}`,
      `out = cv2.addWeighted(img, ${n2(1 + p.amount)}, blurred, ${n2(-p.amount)}, 0)   # img + ${n2(p.amount)} x (img - blurred)`,
    ],
  },
  // ---------- edges ----------
  {
    id: "sobel",
    group: "edges",
    label: "Sobel",
    about: "The difference between the pixels on one side and the other: bright where the brightness changes quickly in x or y.",
    lesson: "convolutions",
    defaults: { dir: 0, alpha: 0.5 },
    params: [DIR, ALPHA(2)],
    gray: true,
    kernels: (p) => [{ label: p.dir ? "Sobel y" : "Sobel x", kernel: { size: 3, data: p.dir ? SOBEL_Y : SOBEL_X } }],
    run: (img, p) => ({ out: convertScaleAbs(sobelF(img, p.dir ? 0 : 1, p.dir ? 1 : 0), img.w, img.h, 1, p.alpha) }),
    code: (p) => [
      `g = cv2.Sobel(img, cv2.CV_64F, ${p.dir ? "0, 1" : "1, 0"}, ksize=3)   # signed values, -1020 to 1020`,
      `out = cv2.convertScaleAbs(g, alpha=${n2(p.alpha)})   # |alpha x g|, clipped to 0..255`,
    ],
  },
  {
    id: "scharr",
    group: "edges",
    label: "Scharr",
    about: "Like Sobel with weights 3, 10, 3 instead of 1, 2, 1: it measures the edge direction more accurately.",
    lesson: "filters-and-features",
    defaults: { dir: 0, alpha: 0.15 },
    params: [DIR, ALPHA(1)],
    gray: true,
    kernels: (p) => [{ label: p.dir ? "Scharr y" : "Scharr x", kernel: { size: 3, data: p.dir ? SCHARR_Y : SCHARR_X } }],
    run: (img, p) => ({ out: convertScaleAbs(sobelF(img, p.dir ? 0 : 1, p.dir ? 1 : 0, true), img.w, img.h, 1, p.alpha) }),
    code: (p) => [`g = cv2.Scharr(img, cv2.CV_64F, ${p.dir ? "0, 1" : "1, 0"})`, `out = cv2.convertScaleAbs(g, alpha=${n2(p.alpha)})`],
  },
  {
    id: "magnitude",
    group: "edges",
    label: "Gradient magnitude",
    about: "Combines Sobel x and Sobel y into the edge strength sqrt(gx² + gy²), whatever the direction of the edge.",
    lesson: "filters-and-features",
    defaults: { alpha: 0.5 },
    params: [ALPHA(2)],
    gray: true,
    kernels: () => [
      { label: "Sobel x", kernel: { size: 3, data: SOBEL_X } },
      { label: "Sobel y", kernel: { size: 3, data: SOBEL_Y } },
    ],
    run: (img, p) => {
      const gx = sobelF(img, 1, 0);
      const gy = sobelF(img, 0, 1);
      for (let i = 0; i < gx.length; i++) gx[i] = Math.sqrt(gx[i] * gx[i] + gy[i] * gy[i]);
      return { out: convertScaleAbs(gx, img.w, img.h, 1, p.alpha) };
    },
    code: (p) => [
      "gx = cv2.Sobel(img, cv2.CV_64F, 1, 0, ksize=3)",
      "gy = cv2.Sobel(img, cv2.CV_64F, 0, 1, ksize=3)",
      "mag = cv2.magnitude(gx, gy)",
      `out = cv2.convertScaleAbs(mag, alpha=${n2(p.alpha)})`,
    ],
  },
  {
    id: "laplacian",
    group: "edges",
    label: "Laplacian",
    about: "The four neighbours minus four times the centre: zero on flat areas and smooth ramps, large on thin lines and corners.",
    lesson: "filters-and-features",
    defaults: { ks: 0, alpha: 1 },
    params: [
      { key: "ks", label: "Kernel", min: 0, max: 1, step: 1, names: ["ksize=1 (4 neighbours)", "ksize=3 (diagonals)"] },
      ALPHA(3),
    ],
    gray: true,
    kernels: (p) => [
      { label: "Kernel 3 × 3", kernel: { size: 3, data: p.ks ? [2, 0, 2, 0, -8, 0, 2, 0, 2] : [0, 1, 0, 1, -4, 1, 0, 1, 0] } },
    ],
    run: (img, p) => ({ out: convertScaleAbs(laplacianF(img, p.ks ? 3 : 1), img.w, img.h, 1, p.alpha) }),
    code: (p) => [`lap = cv2.Laplacian(img, cv2.CV_64F, ksize=${p.ks ? 3 : 1})`, `out = cv2.convertScaleAbs(lap, alpha=${n2(p.alpha)})`],
  },
  {
    id: "canny",
    group: "edges",
    label: "Canny edges",
    about: "Thin, connected edges: strong edges above the high threshold are kept, plus weaker ones above the low threshold that touch them.",
    lesson: "opencv-image-processing",
    defaults: { pre: 1, low: 50, high: 150 },
    params: [
      { key: "pre", label: "Before", min: 0, max: 1, step: 1, names: ["no blur", "Gaussian blur 5 × 5"] },
      { key: "low", label: "Low threshold", min: 0, max: 400, step: 5 },
      { key: "high", label: "High threshold", min: 0, max: 600, step: 5 },
    ],
    gray: true,
    run: (img, p) => {
      const src = p.pre ? gaussianBlur(img, 5) : img;
      return { out: canny(src, Math.min(p.low, p.high), Math.max(p.low, p.high)) };
    },
    code: (p) => [
      ...(p.pre ? ["img = cv2.GaussianBlur(img, (5, 5), 0)"] : []),
      `out = cv2.Canny(img, ${Math.min(p.low, p.high)}, ${Math.max(p.low, p.high)})`,
    ],
  },
  // ---------- thresholds ----------
  {
    id: "threshold",
    group: "threshold",
    label: "Fixed threshold",
    about: "White where the pixel is brighter than the threshold, black elsewhere: one value for the whole image.",
    lesson: "opencv-image-processing",
    defaults: { t: 128, inv: 0 },
    params: [
      { key: "t", label: "Threshold", min: 0, max: 255, step: 1 },
      { key: "inv", label: "Output", min: 0, max: 1, step: 1, names: ["bright becomes white", "inverted"] },
    ],
    gray: true,
    run: (img, p) => ({ out: thresholdBinary(img, p.t, !!p.inv), mark: p.t }),
    code: (p) => [`t, out = cv2.threshold(img, ${p.t}, 255, cv2.THRESH_BINARY${p.inv ? "_INV" : ""})`],
  },
  {
    id: "otsu",
    group: "threshold",
    label: "Otsu threshold",
    about: "Picks the threshold automatically: the one that splits the histogram into two groups that are as far apart as possible.",
    lesson: "opencv-image-processing",
    defaults: { inv: 0 },
    params: [{ key: "inv", label: "Output", min: 0, max: 1, step: 1, names: ["bright becomes white", "inverted"] }],
    gray: true,
    run: (img, p) => {
      const t = otsu(img);
      return { out: thresholdBinary(img, t, !!p.inv), info: `Otsu picked ${t}`, mark: t };
    },
    code: (p) => [`t, out = cv2.threshold(img, 0, 255, cv2.THRESH_BINARY${p.inv ? "_INV" : ""} + cv2.THRESH_OTSU)`, "print(t)   # the threshold Otsu picked"],
  },
  {
    id: "adaptiveMean",
    group: "threshold",
    label: "Adaptive (mean)",
    about: "Compares each pixel with the mean of its own neighbourhood, so it copes with shadows and uneven light.",
    lesson: "opencv-image-processing",
    defaults: { block: 15, C: 8 },
    params: [
      { key: "block", label: "Block size", min: 3, max: 101, step: 2 },
      { key: "C", label: "C (subtracted from the local mean)", min: -30, max: 30, step: 1 },
    ],
    gray: true,
    run: (img, p) => ({ out: adaptiveMean(img, p.block, p.C) }),
    code: (p) => [`out = cv2.adaptiveThreshold(img, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY, ${p.block}, ${p.C})`],
  },
  {
    id: "adaptiveGaussian",
    group: "threshold",
    label: "Adaptive (Gaussian)",
    about: "Like the mean version, but near neighbours count more than far ones in the local average.",
    lesson: "opencv-image-processing",
    defaults: { block: 15, C: 8 },
    params: [
      { key: "block", label: "Block size", min: 3, max: 101, step: 2 },
      { key: "C", label: "C (subtracted from the local mean)", min: -30, max: 30, step: 1 },
    ],
    gray: true,
    run: (img, p) => ({ out: adaptiveGaussian(img, p.block, p.C) }),
    code: (p) => [`out = cv2.adaptiveThreshold(img, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, ${p.block}, ${p.C})`],
  },
  // ---------- morphology ----------
  morphOp("erode", "Erode", "Each pixel becomes the darkest pixel under the kernel: white regions shrink and thin specks disappear.", 1, 3),
  morphOp("dilate", "Dilate", "Each pixel becomes the brightest pixel under the kernel: white regions grow and small gaps close.", 1, 3),
  morphOp("open", "Open", "Erode, then dilate: removes white specks smaller than the kernel and keeps the big shapes.", 1, 5),
  morphOp("close", "Close", "Dilate, then erode: fills black holes and gaps smaller than the kernel.", 1, 5),
  morphOp("gradient", "Morphological gradient", "Dilated minus eroded: the outline of every shape.", 0, 3),
  morphOp("tophat", "Top-hat", "The image minus its opening: only the small bright details remain, the uneven background goes away.", 0, 11),
  morphOp("blackhat", "Black-hat", "The closing minus the image: only the small dark details remain, such as text or scratches.", 0, 11),
  // ---------- colour and light ----------
  {
    id: "gray",
    group: "color",
    label: "Grayscale",
    about: "One brightness per pixel: 0.299 R + 0.587 G + 0.114 B, because the eye is most sensitive to green.",
    lesson: "opencv-image-processing",
    defaults: {},
    params: [],
    run: (img) => ({ out: toGray(img) }),
    code: () => ["out = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)"],
  },
  {
    id: "hsv",
    group: "color",
    label: "HSV channels",
    about: "Splits the colour into hue (which colour, 0 to 179), saturation (how vivid) and value (how bright), shown as gray.",
    lesson: "opencv-image-processing",
    defaults: { ch: 0 },
    params: [{ key: "ch", label: "Channel", min: 0, max: 2, step: 1, names: ["H: hue", "S: saturation", "V: value"] }],
    run: (img, p) => {
      const hsv = toHsv(img);
      const out = blank(img.w, img.h, 1);
      for (let i = 0; i < out.data.length; i++) out.data[i] = hsv.data[3 * i + p.ch];
      return { out };
    },
    code: (p) => ["hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)", `out = hsv[:, :, ${p.ch}]   # ${["H", "S", "V"][p.ch]}`],
  },
  {
    id: "huemask",
    group: "color",
    label: "Keep one colour",
    about: "Converts to HSV and keeps only the pixels whose hue is in the range and that are vivid and bright enough.",
    lesson: "opencv-image-processing",
    defaults: { lo: 170, hi: 8, s: 100, v: 50, show: 0 },
    params: [
      { key: "lo", label: "Hue from", min: 0, max: 179, step: 1 },
      { key: "hi", label: "Hue to (smaller than 'from' wraps around red)", min: 0, max: 179, step: 1 },
      { key: "s", label: "Minimum saturation", min: 0, max: 255, step: 5 },
      { key: "v", label: "Minimum value (brightness)", min: 0, max: 255, step: 5 },
      { key: "show", label: "Show", min: 0, max: 1, step: 1, names: ["the kept colours", "the mask"] },
    ],
    presets: HUE_PRESETS,
    run: (img, p) => {
      const mask = hueMask(toHsv(img), p.lo, p.hi, p.s, p.v);
      let n = 0;
      for (let i = 0; i < mask.data.length; i++) if (mask.data[i]) n++;
      return { out: p.show ? mask : applyMask(img, mask), info: `${((100 * n) / mask.data.length).toFixed(1)} % of the pixels kept` };
    },
    code: (p) => {
      const lines = ["hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)"];
      if (p.lo <= p.hi) lines.push(`mask = cv2.inRange(hsv, (${p.lo}, ${p.s}, ${p.v}), (${p.hi}, 255, 255))`);
      else
        lines.push(
          "# the range wraps around 179 to 0 (red), so it takes two ranges",
          `mask = cv2.bitwise_or(cv2.inRange(hsv, (${p.lo}, ${p.s}, ${p.v}), (179, 255, 255)),`,
          `                      cv2.inRange(hsv, (0, ${p.s}, ${p.v}), (${p.hi}, 255, 255)))`,
        );
      lines.push(p.show ? "out = mask" : "out = cv2.bitwise_and(img, img, mask=mask)");
      return lines;
    },
  },
  {
    id: "invert",
    group: "color",
    label: "Invert",
    about: "255 minus each value: black becomes white and every colour becomes its opposite.",
    lesson: "opencv-image-processing",
    defaults: {},
    params: [],
    run: (img) => ({ out: invert(img) }),
    code: () => ["out = cv2.bitwise_not(img)"],
  },
  {
    id: "brightness",
    group: "color",
    label: "Brightness and contrast",
    about: "Multiplies every value by the contrast and adds the brightness, then clips to 0..255.",
    lesson: "opencv-image-processing",
    defaults: { alpha: 1.3, beta: 10 },
    params: [
      { key: "alpha", label: "Contrast (alpha)", min: 0, max: 3, step: 0.05 },
      { key: "beta", label: "Brightness (beta)", min: -128, max: 128, step: 1 },
    ],
    run: (img, p) => ({ out: brightnessContrast(img, p.alpha, p.beta) }),
    code: (p) => [`out = cv2.addWeighted(img, ${n2(p.alpha)}, img, 0, ${p.beta})   # alpha x img + beta, clipped`],
  },
  {
    id: "gamma",
    group: "color",
    label: "Gamma",
    about: "Bends the brightness curve: gamma below 1 lifts the shadows, above 1 deepens them, and black and white stay put.",
    lesson: "opencv-image-processing",
    defaults: { g: 0.5 },
    params: [{ key: "g", label: "Gamma", min: 0.2, max: 3, step: 0.05 }],
    run: (img, p) => ({ out: applyLut(img, gammaLut(p.g)) }),
    code: (p) => [
      `lut = np.clip(np.round(255 * (np.arange(256) / 255) ** ${n2(p.g)}), 0, 255).astype(np.uint8)`,
      "out = cv2.LUT(img, lut)",
    ],
  },
  {
    id: "equalize",
    group: "color",
    label: "Histogram equalization",
    about: "Spreads the gray values over the whole 0..255 range, so a dull, low-contrast photo uses every level.",
    lesson: "opencv-image-processing",
    defaults: {},
    params: [],
    gray: true,
    run: (img) => ({ out: equalizeHist(img) }),
    code: () => ["out = cv2.equalizeHist(img)"],
  },
  {
    id: "clahe",
    group: "color",
    label: "CLAHE",
    about: "Equalizes each tile of the image on its own, with a limit on how much contrast it may add, then blends the tiles.",
    lesson: "opencv-image-processing",
    defaults: { clip: 2, tiles: 8 },
    params: [
      { key: "clip", label: "Clip limit", min: 0.5, max: 10, step: 0.5 },
      { key: "tiles", label: "Tiles per side", min: 2, max: 16, step: 1 },
    ],
    gray: true,
    heavy: true,
    run: (img, p) => ({ out: clahe(img, p.clip, p.tiles) }),
    code: (p) => [`clahe = cv2.createCLAHE(clipLimit=${n2(p.clip)}, tileGridSize=(${p.tiles}, ${p.tiles}))`, "out = clahe.apply(img)"],
  },
  // ---------- geometry ----------
  {
    id: "resize",
    group: "geometry",
    label: "Resize",
    about: "Changes the number of pixels: nearest copies one pixel, bilinear blends four, area averages all the pixels it covers.",
    lesson: "opencv-image-processing",
    defaults: { f: 0.35, interp: 0 },
    params: [
      { key: "f", label: "Scale factor", min: 0.1, max: 2, step: 0.05 },
      { key: "interp", label: "Interpolation", min: 0, max: 2, step: 1, names: ["nearest", "bilinear", "area"] },
    ],
    run: (img, p) => {
      const out = resize(img, p.f, (["nearest", "linear", "area"] as const)[p.interp]);
      return { out, info: `${img.w} × ${img.h} becomes ${out.w} × ${out.h} pixels, shown enlarged` };
    },
    code: (p) => [
      `out = cv2.resize(img, None, fx=${n2(p.f)}, fy=${n2(p.f)}, interpolation=cv2.${["INTER_NEAREST", "INTER_LINEAR", "INTER_AREA"][p.interp]})`,
    ],
  },
  {
    id: "rotate",
    group: "geometry",
    label: "Rotate",
    about: "Turns the image about its centre (positive angles turn it counterclockwise); corners that come from outside are black.",
    lesson: "opencv-image-processing",
    defaults: { angle: 20, scale: 1 },
    params: [
      { key: "angle", label: "Angle (degrees)", min: -180, max: 180, step: 1 },
      { key: "scale", label: "Scale", min: 0.3, max: 1.5, step: 0.05 },
    ],
    run: (img, p) => ({ out: warpAffine(img, rotationMatrix((img.w - 1) / 2, (img.h - 1) / 2, p.angle, p.scale), img.w, img.h) }),
    code: (p) => [
      "h, w = img.shape[:2]",
      `M = cv2.getRotationMatrix2D(((w - 1) / 2, (h - 1) / 2), ${p.angle}, ${n2(p.scale)})   # a 2 x 3 matrix`,
      "out = cv2.warpAffine(img, M, (w, h))",
    ],
  },
  {
    id: "flip",
    group: "geometry",
    label: "Flip",
    about: "Mirrors the image left to right, upside down, or both (which is the same as turning it by 180 degrees).",
    lesson: "opencv-image-processing",
    defaults: { code: 0 },
    params: [{ key: "code", label: "Flip", min: 0, max: 2, step: 1, names: ["left-right", "upside down", "both"] }],
    run: (img, p) => ({ out: flip(img, ([1, 0, -1] as const)[p.code]) }),
    code: (p) => [`out = cv2.flip(img, ${[1, 0, -1][p.code]})`],
  },
  {
    id: "crop",
    group: "geometry",
    label: "Crop",
    about: "Keeps a rectangle of the image; in Python this is plain array slicing, rows first.",
    lesson: "opencv-image-processing",
    defaults: { x: 25, y: 25, cw: 50, ch: 50 },
    params: [
      { key: "x", label: "Left (% of the width)", min: 0, max: 90, step: 1 },
      { key: "y", label: "Top (% of the height)", min: 0, max: 90, step: 1 },
      { key: "cw", label: "Width (%)", min: 5, max: 100, step: 1 },
      { key: "ch", label: "Height (%)", min: 5, max: 100, step: 1 },
    ],
    run: (img, p) => {
      const r = cropRect(img.w, img.h, p);
      return { out: crop(img, r.x, r.y, r.w, r.h), info: `${r.w} × ${r.h} pixels from (${r.x}, ${r.y})` };
    },
    code: (p, ctx) => {
      const r = cropRect(ctx.w, ctx.h, p);
      return [`out = img[${r.y}:${r.y + r.h}, ${r.x}:${r.x + r.w}]   # rows (y) first, then columns (x)`];
    },
  },
  // ---------- noise ----------
  {
    id: "gnoise",
    group: "noise",
    label: "Add grainy noise",
    about: "Adds a random value from a bell curve to every pixel, like the grain of a photo taken in low light.",
    lesson: "filters-and-features",
    defaults: { sigma: 20 },
    params: [{ key: "sigma", label: "Spread (standard deviation)", min: 0, max: 80, step: 1 }],
    run: (img, p) => ({ out: addGaussianNoise(img, p.sigma, seeded(7)) }),
    code: (p) => [
      "rng = np.random.default_rng(0)",
      `out = np.clip(img + rng.normal(0, ${p.sigma}, img.shape), 0, 255).astype(np.uint8)`,
    ],
  },
  {
    id: "spnoise",
    group: "noise",
    label: "Add salt and pepper",
    about: "Turns a share of the pixels pure black or pure white, like dead pixels or dust; a median blur removes it best.",
    lesson: "filters-and-features",
    defaults: { amount: 0.05 },
    params: [{ key: "amount", label: "Share of the pixels", min: 0, max: 0.4, step: 0.01 }],
    run: (img, p) => ({ out: addSaltPepper(img, p.amount, seeded(11)) }),
    code: (p) => [
      "rng = np.random.default_rng(0)",
      "r = rng.random(img.shape[:2])",
      "out = img.copy()",
      `out[r < ${n2(p.amount / 2)}] = 0`,
      `out[(r >= ${n2(p.amount / 2)}) & (r < ${n2(p.amount)})] = 255`,
    ],
  },
  // ---------- custom ----------
  {
    id: "custom",
    group: "custom",
    label: "3 × 3 kernel editor",
    about: "Type any nine numbers: each output pixel is the sum of the nine pixels around it times these weights, plus the offset.",
    lesson: "convolutions",
    defaults: { k0: 0, k1: -1, k2: 0, k3: -1, k4: 5, k5: -1, k6: 0, k7: -1, k8: 0, delta: 0 },
    params: [{ key: "delta", label: "Offset added to the result (128 shows negative values as dark)", min: 0, max: 255, step: 1 }],
    kernels: (p) => [{ label: "Your kernel", kernel: { size: 3, data: customKernel(p) } }],
    run: (img, p) => {
      const f = filter2DF(img, customKernel(p), 3);
      if (p.delta) for (let i = 0; i < f.length; i++) f[i] += p.delta;
      return { out: saturateImg(f, img.w, img.h, img.c) };
    },
    code: (p) => [pyKernel(customKernel(p)), `out = cv2.filter2D(img, -1, kernel${p.delta ? `, delta=${p.delta}` : ""})`],
  },
];

export function cropRect(w: number, h: number, p: Params) {
  const x = Math.min(w - 1, Math.trunc((w * p.x) / 100));
  const y = Math.min(h - 1, Math.trunc((h * p.y) / 100));
  return { x, y, w: Math.max(1, Math.min(w - x, Math.trunc((w * p.cw) / 100))), h: Math.max(1, Math.min(h - y, Math.trunc((h * p.ch) / 100))) };
}

export const OP_BY_ID: Record<string, FilterOp> = Object.fromEntries(FILTER_OPS.map((o) => [o.id, o]));

export const isHeavy = (op: FilterOp, p: Params) => (typeof op.heavy === "function" ? op.heavy(p) : !!op.heavy);

/** Runs an operation, converting to gray first when it needs one channel. */
export function runFilter(op: FilterOp, img: Img, p: Params): RunResult {
  return op.run(op.gray ? toGray(img) : img, p);
}

export type NoiseKind = "none" | "gaussian" | "salt";

/** Noise added to the input before the operation, to test the filters on it. */
export function noisyInput(img: Img, kind: NoiseKind, amount: number): Img {
  if (kind === "gaussian" && amount > 0) return addGaussianNoise(img, amount, seeded(5));
  if (kind === "salt" && amount > 0) return addSaltPepper(img, amount / 100, seeded(9));
  return img;
}

/** The whole script: read the image, add the test noise, run the operation, save and show the result. */
export function filterScript(op: FilterOp, p: Params, file: string, ctx: CodeCtx, outGray: boolean, noise: NoiseKind, amount: number): string {
  const lines = [
    "import cv2",
    "import numpy as np",
    "import matplotlib.pyplot as plt",
    "",
    `img = cv2.imread("${file}")   # BGR, ${ctx.h} x ${ctx.w} x 3`,
  ];
  if (noise === "gaussian" && amount > 0)
    lines.push("rng = np.random.default_rng(1)", `img = np.clip(img + rng.normal(0, ${amount}, img.shape), 0, 255).astype(np.uint8)   # test noise`);
  if (noise === "salt" && amount > 0)
    lines.push(
      "rng = np.random.default_rng(1)",
      "r = rng.random(img.shape[:2])",
      `img[r < ${n2(amount / 200)}] = 0   # test noise: salt and pepper`,
      `img[(r >= ${n2(amount / 200)}) & (r < ${n2(amount / 100)})] = 255`,
    );
  if (op.gray) lines.push("img = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)");
  lines.push(...op.code(p, ctx));
  const stem = file.replace(/\.png$/, "");
  lines.push(
    "",
    `cv2.imwrite("${stem}-${op.id}.png", out)`,
    outGray ? 'plt.imshow(out, cmap="gray", vmin=0, vmax=255)' : "plt.imshow(cv2.cvtColor(out, cv2.COLOR_BGR2RGB))",
    'plt.axis("off")',
    "plt.show()",
  );
  return lines.join("\n");
}
