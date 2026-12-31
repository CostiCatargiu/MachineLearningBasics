// The four box losses of the YOLO family, and gradient descent on a single box.
export type B = { x: number; y: number; w: number; h: number };
export type LossId = "iou" | "giou" | "diou" | "ciou";
export const LOSSES: { id: LossId; name: string; color: string }[] = [
  { id: "iou", name: "IoU", color: "#94a3b8" },
  { id: "giou", name: "GIoU", color: "#22d3ee" },
  { id: "diou", name: "DIoU", color: "#f59e0b" },
  { id: "ciou", name: "CIoU", color: "#f472b6" },
];

export function parts(p: B, t: B) {
  const x1 = Math.max(p.x - p.w / 2, t.x - t.w / 2);
  const x2 = Math.min(p.x + p.w / 2, t.x + t.w / 2);
  const y1 = Math.max(p.y - p.h / 2, t.y - t.h / 2);
  const y2 = Math.min(p.y + p.h / 2, t.y + t.h / 2);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = p.w * p.h + t.w * t.h - inter;
  // the smallest box around both
  const cw = Math.max(p.x + p.w / 2, t.x + t.w / 2) - Math.min(p.x - p.w / 2, t.x - t.w / 2);
  const ch = Math.max(p.y + p.h / 2, t.y + t.h / 2) - Math.min(p.y - p.h / 2, t.y - t.h / 2);
  const iou = inter / union;
  const empty = (cw * ch - union) / (cw * ch);
  const centre = ((p.x - t.x) ** 2 + (p.y - t.y) ** 2) / (cw ** 2 + ch ** 2);
  const v = (4 / Math.PI ** 2) * (Math.atan(t.w / t.h) - Math.atan(p.w / p.h)) ** 2;
  return { iou, empty, centre, v, alpha: iou > 0 && v > 0 ? v / (1 - iou + v) : 0 };
}

/** alpha: CIoU treats this weight as a constant when it computes slopes, so it can be passed in. */
export function loss(id: LossId, p: B, t: B, alpha?: number) {
  const q = parts(p, t);
  const base = 1 - q.iou;
  if (id === "iou") return base;
  if (id === "giou") return base + q.empty;
  if (id === "diou") return base + q.centre;
  return base + q.centre + (alpha ?? q.alpha) * q.v;
}

/** The slope of the loss for x, y, w and h, measured with a tiny change of each number. */
export function slope(id: LossId, p: B, t: B): B {
  const a = parts(p, t).alpha;
  const e = 1e-4;
  const d = (k: keyof B) => (loss(id, { ...p, [k]: p[k] + e }, t, a) - loss(id, { ...p, [k]: p[k] - e }, t, a)) / (2 * e);
  return { x: d("x"), y: d("y"), w: d("w"), h: d("h") };
}

/** One step downhill. Sizes are in units of the picture's side. The step is longer while the boxes are far apart and shorter when they almost match. */
export function step(id: LossId, p: B, t: B, rate = 0.0025): B {
  const g = slope(id, p, t);
  const { iou } = parts(p, t);
  const r = rate * (2 - iou) * Math.min(1, 0.05 + 3 * (1 - iou));
  return { x: p.x - r * g.x, y: p.y - r * g.y, w: Math.max(0.02, p.w - r * g.w), h: Math.max(0.02, p.h - r * g.h) };
}
