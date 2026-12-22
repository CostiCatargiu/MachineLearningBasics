// Decoding and NMS for the official YOLOX ONNX export, as in YOLOX's demo/ONNXRuntime/onnx_inference.py
// and yolox/utils/demo_utils.py (demo_postprocess).

export const STRIDES = [8, 16, 32] as const;
/** Cells per side of the three grids: 52, 26 and 13 for a 416 input, 80, 40 and 20 for 640. */
export const gridsFor = (input: number) => STRIDES.map((s) => input / s);
/** One prediction per cell: 3,549 for a 416 input, 8,400 for 640. */
export const positionsFor = (input: number) => gridsFor(input).reduce((a, g) => a + g * g, 0);
/** 4 box numbers, 1 objectness, 80 class scores. */
export const VALUES = 85;
/** Candidates below this score are dropped in the worker; the score slider starts here. */
export const MIN_SCORE = 0.05;

/** One box in the model's input square, before mapping back to the photo. */
export type Cand = { x1: number; y1: number; x2: number; y2: number; score: number; cls: number };

/**
 * Turns the raw output (1 × positions × 85) into boxes: xy = (raw xy + cell) × stride, wh = exp(raw wh) × stride,
 * score = objectness × best class score. Keeps the boxes with a score of at least minScore, best first.
 */
export function decode(out: Float32Array, input: number, minScore = MIN_SCORE): Cand[] {
  const cands: Cand[] = [];
  const grids = gridsFor(input);
  if (out.length !== positionsFor(input) * VALUES) throw new Error(`The model gave ${out.length} numbers, expected ${positionsFor(input) * VALUES} for a ${input} input`);
  let i = 0;
  for (let level = 0; level < STRIDES.length; level++) {
    const stride = STRIDES[level];
    const g = grids[level];
    for (let gy = 0; gy < g; gy++) {
      for (let gx = 0; gx < g; gx++, i++) {
        const o = i * VALUES;
        const obj = out[o + 4];
        if (obj < minScore) continue;
        let cls = 0;
        let best = out[o + 5];
        for (let c = 1; c < VALUES - 5; c++) {
          const v = out[o + 5 + c];
          if (v > best) {
            best = v;
            cls = c;
          }
        }
        const score = obj * best;
        if (score < minScore) continue;
        const cx = (out[o] + gx) * stride;
        const cy = (out[o + 1] + gy) * stride;
        const w = Math.exp(out[o + 2]) * stride;
        const h = Math.exp(out[o + 3]) * stride;
        cands.push({ x1: cx - w / 2, y1: cy - h / 2, x2: cx + w / 2, y2: cy + h / 2, score, cls });
      }
    }
  }
  return cands.sort((a, b) => b.score - a.score);
}

export function iou(a: Cand, b: Cand) {
  const w = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1);
  const h = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
  if (w <= 0 || h <= 0) return 0;
  const inter = w * h;
  return inter / ((a.x2 - a.x1) * (a.y2 - a.y1) + (b.x2 - b.x1) * (b.y2 - b.y1) - inter);
}

/** The candidates with a score of at least scoreThr, best first. */
export function aboveThreshold(cands: Cand[], scoreThr: number) {
  return cands.filter((c) => c.score >= scoreThr);
}

/**
 * Class-aware NMS on boxes sorted best first: a box is removed when a better box of the same class
 * overlaps it with an IoU above iouThr.
 */
export function nms(sorted: Cand[], iouThr: number): Cand[] {
  const keep: Cand[] = [];
  for (const c of sorted) {
    if (!keep.some((k) => k.cls === c.cls && iou(k, c) > iouThr)) keep.push(c);
  }
  return keep;
}
