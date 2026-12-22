// Box helpers shared by the object detection demos. Boxes use corner format (x1, y1, x2, y2), y pointing down.

export type Box = { x1: number; y1: number; x2: number; y2: number };

export const boxW = (b: Box) => b.x2 - b.x1;
export const boxH = (b: Box) => b.y2 - b.y1;
export const area = (b: Box) => Math.max(0, boxW(b)) * Math.max(0, boxH(b));

export function intersection(a: Box, b: Box): Box | null {
  const x1 = Math.max(a.x1, b.x1);
  const y1 = Math.max(a.y1, b.y1);
  const x2 = Math.min(a.x2, b.x2);
  const y2 = Math.min(a.y2, b.y2);
  return x2 > x1 && y2 > y1 ? { x1, y1, x2, y2 } : null;
}

export function iou(a: Box, b: Box) {
  const inter = intersection(a, b);
  const i = inter ? area(inter) : 0;
  const u = area(a) + area(b) - i;
  return u > 0 ? i / u : 0;
}

export type NmsRound = {
  /** Index of the box kept in this round (the highest score left). */
  keep: number;
  /** IoU of the kept box with every box still left after it. */
  ious: { idx: number; iou: number }[];
  /** Boxes removed in this round: IoU above the threshold. */
  removed: number[];
};

/** Greedy non-maximum suppression, recorded round by round. A box is removed when its IoU is above the threshold. */
export function nmsRounds(boxes: Box[], scores: number[], threshold: number): NmsRound[] {
  let left = boxes.map((_, i) => i).sort((a, b) => scores[b] - scores[a]);
  const rounds: NmsRound[] = [];
  while (left.length > 0) {
    const [keep, ...rest] = left;
    const ious = rest.map((idx) => ({ idx, iou: iou(boxes[keep], boxes[idx]) }));
    const removed = ious.filter((o) => o.iou > threshold).map((o) => o.idx);
    rounds.push({ keep, ious, removed });
    left = rest.filter((i) => !removed.includes(i));
  }
  return rounds;
}

export const nms = (boxes: Box[], scores: number[], threshold: number) =>
  nmsRounds(boxes, scores, threshold).map((r) => r.keep);

export const round = (v: number, d = 0) => Math.round(v * 10 ** d) / 10 ** d;

/** Move a box a fraction t of the way towards a target box. */
export const lerpBox = (a: Box, b: Box, t: number): Box => ({
  x1: a.x1 + (b.x1 - a.x1) * t,
  y1: a.y1 + (b.y1 - a.y1) * t,
  x2: a.x2 + (b.x2 - a.x2) * t,
  y2: a.y2 + (b.y2 - a.y2) * t,
});

/** Random box around a target: shift and scale by up to `amount` of its size. */
export function jitter(b: Box, rand: () => number, amount: number): Box {
  const w = boxW(b);
  const h = boxH(b);
  const cx = (b.x1 + b.x2) / 2 + (rand() * 2 - 1) * amount * w;
  const cy = (b.y1 + b.y2) / 2 + (rand() * 2 - 1) * amount * h;
  const nw = w * (1 + (rand() * 2 - 1) * amount);
  const nh = h * (1 + (rand() * 2 - 1) * amount);
  return {
    x1: round(cx - nw / 2),
    y1: round(cy - nh / 2),
    x2: round(cx + nw / 2),
    y2: round(cy + nh / 2),
  };
}
