// Geometry of axis-aligned and oriented (rotated) boxes, shared by the lesson demos and the Playground.
// Image coordinates: x to the right, y down. An oriented box is (cx, cy, w, h, angle) with the angle in
// radians; the corners use the same formula as Ultralytics' xywhr2xyxyxyxy, so with y pointing down a
// positive angle turns the box clockwise on screen.

export type Pt = [number, number];
/** Axis-aligned box by its corners. */
export type XYXY = { x1: number; y1: number; x2: number; y2: number };
/** Oriented box: center, width, height and angle in radians. */
export type RBox = { cx: number; cy: number; w: number; h: number; angle: number };

/** The 4 corners, in the order Ultralytics uses: center + v1 + v2, + v1 - v2, - v1 - v2, - v1 + v2. */
export function corners(b: RBox): Pt[] {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  const v1: Pt = [(b.w / 2) * c, (b.w / 2) * s];
  const v2: Pt = [(-b.h / 2) * s, (b.h / 2) * c];
  return [
    [b.cx + v1[0] + v2[0], b.cy + v1[1] + v2[1]],
    [b.cx + v1[0] - v2[0], b.cy + v1[1] - v2[1]],
    [b.cx - v1[0] - v2[0], b.cy - v1[1] - v2[1]],
    [b.cx - v1[0] + v2[0], b.cy - v1[1] + v2[1]],
  ];
}

/** Area of a simple polygon (shoelace formula), always positive. */
export function polygonArea(p: Pt[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}

function signedArea(p: Pt[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) a += p[i][0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * p[i][1];
  return a / 2;
}

/** Intersection of two convex polygons (Sutherland-Hodgman clipping). */
export function clipConvex(subject: Pt[], clip: Pt[]): Pt[] {
  const orient = signedArea(clip) >= 0 ? 1 : -1;
  const inside = (p: Pt, a: Pt, b: Pt) => orient * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) >= -1e-9;
  const cross = (p: Pt, q: Pt, a: Pt, b: Pt): Pt => {
    const a1 = b[1] - a[1];
    const b1 = a[0] - b[0];
    const c1 = a1 * a[0] + b1 * a[1];
    const a2 = q[1] - p[1];
    const b2 = p[0] - q[0];
    const c2 = a2 * p[0] + b2 * p[1];
    const det = a1 * b2 - a2 * b1;
    if (Math.abs(det) < 1e-12) return p;
    return [(b2 * c1 - b1 * c2) / det, (a1 * c2 - a2 * c1) / det];
  };
  let out = subject;
  for (let i = 0; i < clip.length && out.length; i++) {
    const a = clip[i];
    const b = clip[(i + 1) % clip.length];
    const input = out;
    out = [];
    for (let j = 0; j < input.length; j++) {
      const cur = input[j];
      const prev = input[(j + input.length - 1) % input.length];
      const curIn = inside(cur, a, b);
      const prevIn = inside(prev, a, b);
      if (curIn) {
        if (!prevIn) out.push(cross(prev, cur, a, b));
        out.push(cur);
      } else if (prevIn) out.push(cross(prev, cur, a, b));
    }
  }
  return out;
}

/** IoU of two oriented boxes, from the exact overlap polygon. */
export function rotatedIoU(a: RBox, b: RBox): number {
  const inter = polygonArea(clipConvex(corners(a), corners(b)));
  const union = a.w * a.h + b.w * b.h - inter;
  return union > 0 ? inter / union : 0;
}

/** IoU of two axis-aligned boxes. */
export function iouXYXY(a: XYXY, b: XYXY): number {
  const w = Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1));
  const h = Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1));
  const inter = w * h;
  const union = (a.x2 - a.x1) * (a.y2 - a.y1) + (b.x2 - b.x1) * (b.y2 - b.y1) - inter;
  return union > 0 ? inter / union : 0;
}

/** The smallest axis-aligned box around an oriented box: what a normal detector would draw. */
export function enclosingBox(b: RBox): XYXY {
  const p = corners(b);
  const xs = p.map((q) => q[0]);
  const ys = p.map((q) => q[1]);
  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
}

/** Share of the enclosing axis-aligned box that is background (not the object). */
export function wastedShare(b: RBox): number {
  const e = enclosingBox(b);
  const area = (e.x2 - e.x1) * (e.y2 - e.y1);
  return area > 0 ? 1 - (b.w * b.h) / area : 0;
}

/**
 * Greedy non-maximum suppression with any IoU function. Returns the indices kept, by falling score;
 * equal scores keep the lower index first.
 */
export function nms<T>(boxes: T[], scores: number[], threshold: number, iou: (a: T, b: T) => number): number[] {
  const order = scores.map((s, i) => [s, i] as const).sort((p, q) => q[0] - p[0] || p[1] - q[1]).map((p) => p[1]);
  const kept: number[] = [];
  for (const i of order) if (kept.every((k) => iou(boxes[k], boxes[i]) <= threshold)) kept.push(i);
  return kept;
}

/**
 * One rectangle has several (w, h, angle) descriptions: swapping w and h and adding 90 degrees gives the same box,
 * and so does adding 180 degrees. This picks one: the long side first and the angle in [0, pi).
 */
export function longSideFirst(b: RBox): RBox {
  const swap = b.w < b.h;
  const w = swap ? b.h : b.w;
  const h = swap ? b.w : b.h;
  let angle = (swap ? b.angle + Math.PI / 2 : b.angle) % Math.PI;
  if (angle < 0) angle += Math.PI;
  return { cx: b.cx, cy: b.cy, w, h, angle };
}

/**
 * The form Ultralytics uses for training labels (docs.ultralytics.com/tasks/obb, 2026): the long side as w and
 * the angle in [-pi/4, 3pi/4), that is [-45, 135) degrees.
 */
export function ultralyticsCanonical(b: RBox): RBox {
  const l = longSideFirst(b);
  const angle = l.angle >= (3 * Math.PI) / 4 ? l.angle - Math.PI : l.angle;
  return { ...l, angle };
}

/** An oriented box as a 2D Gaussian: mean = center, covariance = R diag(w^2/12, h^2/12) R^T. */
export function gaussian(b: RBox): { mean: Pt; cov: [number, number, number] } {
  const a = (b.w * b.w) / 12;
  const d = (b.h * b.h) / 12;
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  // [sxx, sxy, syy]
  return { mean: [b.cx, b.cy], cov: [a * c * c + d * s * s, (a - d) * c * s, a * s * s + d * c * c] };
}

/**
 * ProbIoU: 1 minus the Hellinger distance between the two boxes seen as Gaussians.
 * It is smooth in the angle and the same for every equivalent description of a box.
 */
export function probIoU(p: RBox, q: RBox): number {
  const g1 = gaussian(p);
  const g2 = gaussian(q);
  const sxx = (g1.cov[0] + g2.cov[0]) / 2;
  const sxy = (g1.cov[1] + g2.cov[1]) / 2;
  const syy = (g1.cov[2] + g2.cov[2]) / 2;
  const det = sxx * syy - sxy * sxy;
  const dx = g1.mean[0] - g2.mean[0];
  const dy = g1.mean[1] - g2.mean[1];
  const maha = (syy * dx * dx - 2 * sxy * dx * dy + sxx * dy * dy) / det;
  const det1 = g1.cov[0] * g1.cov[2] - g1.cov[1] * g1.cov[1];
  const det2 = g2.cov[0] * g2.cov[2] - g2.cov[1] * g2.cov[1];
  const bd = maha / 8 + 0.5 * Math.log(det / Math.sqrt(det1 * det2));
  const bc = Math.exp(-bd);
  return 1 - Math.sqrt(Math.max(0, 1 - bc));
}

/**
 * The clipping of `subject` by `clip` one edge at a time, for teaching: entry i is the polygon left after
 * the first i + 1 edges of `clip`. The last entry equals clipConvex(subject, clip). Each edge is applied
 * by clipping with a large quad that stands for the half-plane on the inner side of that edge.
 */
export function clipSteps(subject: Pt[], clip: Pt[]): Pt[][] {
  const o = signedArea(clip) >= 0 ? 1 : -1;
  const M = 1e4;
  const steps: Pt[][] = [];
  let cur = subject;
  for (let i = 0; i < clip.length; i++) {
    const a = clip[i];
    const b = clip[(i + 1) % clip.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const d: Pt = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const n: Pt = [-o * d[1], o * d[0]];
    const p1: Pt = [a[0] - M * d[0], a[1] - M * d[1]];
    const p2: Pt = [b[0] + M * d[0], b[1] + M * d[1]];
    const half: Pt[] = [p1, p2, [p2[0] + M * n[0], p2[1] + M * n[1]], [p1[0] + M * n[0], p1[1] + M * n[1]]];
    cur = cur.length ? clipConvex(cur, half) : cur;
    steps.push(cur);
  }
  return steps;
}

/** The label line of an oriented box in the Ultralytics OBB format: class, then 4 corners normalized to 0..1. */
export function obbLabelLine(cls: number, b: RBox, imgW: number, imgH: number, digits = 4): string {
  return [cls, ...corners(b).flatMap(([x, y]) => [(x / imgW).toFixed(digits), (y / imgH).toFixed(digits)])].join(" ");
}

/** The label line of an axis-aligned box in the YOLO format: class, center x, center y, width, height, normalized. */
export function yoloLabelLine(cls: number, e: XYXY, imgW: number, imgH: number, digits = 4): string {
  const f = (v: number) => v.toFixed(digits);
  return [cls, f((e.x1 + e.x2) / 2 / imgW), f((e.y1 + e.y2) / 2 / imgH), f((e.x2 - e.x1) / imgW), f((e.y2 - e.y1) / imgH)].join(" ");
}
